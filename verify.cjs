const assert = require('node:assert/strict')
const fs = require('node:fs')
const {stripTypeScriptTypes} = require('node:module')
const vue = require('vue')
const {test} = require('node:test')
const code = ['downloadReportCsv.ts','useRegionalPage.ts'].map(f =>
  fs.readFileSync(f,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
const factory = Function('Vue','useAuthStore','useWorkspaceStore','request','document','toast','setTimeout',
  'const {computed,ref,shallowRef,watch}=Vue,onBeforeUnmount=()=>{};'+stripTypeScriptTypes(code)+';return useRegionalPage')
for (const scenario of ['stable','revoked','offline','false','changedOrg','role','logout','query','archive','invalidCsv']){
  test(scenario,async()=>{
    const auth=vue.reactive({accessToken:'fixture',currentUser:{orgId:11,userId:22,permissions:['rpt:view']}})
    const workspace=vue.reactive({role:'one'})
    const filter=vue.ref('sample')
    const {promise,resolve,reject}=Promise.withResolvers()
    let clicks=0, requests=0, errors=0
    const check=({url,params})=>{
      requests++
      assert.equal(url,'/reports/regional-summary/export-access')
      assert.equal(params.earId,scenario==='archive'?undefined:'a')
      return promise
    }
    const document={body:{appendChild(){}},createElement:()=>({click(){clicks++},remove(){}})}
    const usePage=factory(vue,()=>auth,()=>workspace,check,document,
      {success(){},error(){errors++}},fn=>fn())
    const page=usePage(()=>({earId:scenario==='archive'?undefined:'a',keyword:filter.value}),
      async()=>({list:[{}],total:1,page:1,size:50}))
    await page.load()
    const csv=Promise.withResolvers()
    const result=page.download('test.csv',()=>csv.promise)
    assert.equal(requests,0)
    csv.resolve(new Blob(['a,b'],{type:scenario==='invalidCsv'?'application/json':'text/csv'}))
    await new Promise(setImmediate)
    assert.equal(requests,1)
    assert.equal(clicks,0)
    if(scenario==='changedOrg') auth.currentUser.orgId=12
    if(scenario==='role') workspace.role='two'
    if(scenario==='logout') auth.accessToken=''
    if(scenario==='query') filter.value='changed'
    if(['revoked','offline'].includes(scenario)) reject(Error(scenario))
    else resolve(scenario!=='false')
    await result
    assert.equal(clicks,Number(['stable','archive'].includes(scenario)))
    assert.equal(errors,Number(['revoked','offline','false','invalidCsv'].includes(scenario)))
    assert.equal(page.exporting.value,false)
  })
}
