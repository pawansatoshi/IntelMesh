// Limit decoded bytes even if the transfer is compressed or has no Content-Length.
export async function readText(response,limit){
  const fail=()=>{throw Object.assign(new Error('Invalid upstream response'),{status:502})}
  if(!response.body||!Number.isSafeInteger(limit)||limit<=0)fail()
  const reader=response.body.getReader()
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let bytes=0,text=''
  try{
    for(;;){
      const {done,value}=await reader.read()
      if(done)return text+decoder.decode()
      bytes+=value.byteLength
      if(bytes>limit)fail()
      text+=decoder.decode(value,{stream:true})
    }
  }catch(error){
    await reader.cancel().catch(()=>{})
    if(error instanceof TypeError)fail()
    throw error
  }finally{reader.releaseLock()}
}
