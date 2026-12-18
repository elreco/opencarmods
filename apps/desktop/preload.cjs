const {contextBridge,ipcRenderer}=require('electron')
if(process.isMainFrame&&location.protocol==='ocm:'&&location.host==='studio'){
 contextBridge.exposeInMainWorld('openCarMods',{
  status:()=>ipcRenderer.invoke('codex:status'),
  login:()=>ipcRenderer.invoke('codex:login'),
  edit:(job)=>ipcRenderer.invoke('codex:edit',job),
  cancel:()=>ipcRenderer.send('codex:cancel')
 })
}
