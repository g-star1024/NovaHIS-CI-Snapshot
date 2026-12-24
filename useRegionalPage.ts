import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useAuthStore } from '../../stores/auth'
import { useWorkspaceStore } from '../../stores/workspace'
import { request } from '../../api/http'
import { downloadReportCsv } from '../../api/report'
import { toast } from '../../components/toast'

interface Page {
  list: unknown[]
  total: number
  page: number
  size: number
}

// 每个报表实例持有独立的查询版本。翻页、改筛选或离开页面都使旧输出失效。
export function useRegionalPage<Q extends object, P extends Page>(
  query: () => Q,
  read: (params: Q & { page: number; size: number }) => Promise<P>,
) {
  const data = shallowRef<P>()
  const applied = shallowRef<Q>()
  const page = ref(1)
  const size = ref(50)
  const pages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / size.value)))
  const state = ref<'pending' | 'loading' | 'failed' | 'ready'>('pending')
  const exporting = ref(false)
  let revision = 0

  function invalidate() {
    revision++
    exporting.value = false
    state.value = 'pending'
    data.value = undefined
    applied.value = undefined
  }
  const auth = useAuthStore()
  const workspace = useWorkspaceStore()
  watch([
    () => auth.accessToken,
    () => auth.ending,
    () => workspace.role,
    () => JSON.stringify([auth.currentUser, auth.loginUser].map(user =>
      user && [user.userId, user.orgId, user.roles, user.permissions],
    )),
    () => auth.loginUser?.position,
    () => workspace.scope,
  ], invalidate, { flush: 'sync' })
  watch(() => JSON.stringify([query(), size.value]), invalidate, { flush: 'sync' })
  onBeforeUnmount(invalidate)

  async function load(target = 1): Promise<void> {
    invalidate()
    const id = revision
    const criteria = query()
    page.value = target
    state.value = 'loading'
    try {
      const result = await read({ ...criteria, page: target, size: size.value })
      if (id !== revision) return
      const last = Math.max(1, Math.ceil(result.total / size.value))
      if (target > last) return load(last)
      if (result.total && !result.list.length) {
        state.value = 'failed'
        return
      }
      applied.value = criteria
      data.value = result
      state.value = 'ready'
    } catch {
      if (id === revision) state.value = 'failed'
    }
  }

  async function download(filename: string, exportCsv: (params: Q) => Promise<Blob>) {
    if (!applied.value || exporting.value || !data.value?.list.length) return
    const id = revision
    exporting.value = true
    try {
      const blob = await exportCsv(applied.value)
      if (id !== revision) return
      // CSV 生成期间管理员可能已撤权，令牌和本地用户信息仍未变化。
      const allowed = await request<boolean>({
        url: '/reports/regional-summary/export-access',
        params: { earId: 'earId' in applied.value ? applied.value.earId : undefined },
      })
      if (id !== revision) return
      if (allowed !== true) throw new Error('无法确认导出权限，请重新查询')
      downloadReportCsv(blob, filename)
      toast.success('已导出全部筛选结果')
    } catch (error) {
      if (id === revision) toast.error(error instanceof Error ? error.message : '导出失败，请重试')
    } finally {
      if (id === revision) exporting.value = false
    }
  }
  return { data, applied, page, size, pages, state, exporting, load, invalidate, download }
}
