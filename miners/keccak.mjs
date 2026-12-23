// Keccak-256 as Ethereum uses it, and the name hash built from it. Node's sha3-256 pads differently, so it cannot be used.
const mask=(1n<<64n)-1n,rotate=(x,n)=>n?((x<<BigInt(n))|(x>>BigInt(64-n)))&mask:x
const constants=[],offsets=new Array(25).fill(0)
{
  // Both tables follow from the definition: an LFSR for the round constants, a walk for the rotations.
  let r=1
  for(let round=0;round<24;round++){
    let c=0n
    for(let j=0;j<7;j++){
      if(r&1)c|=1n<<BigInt((1<<j)-1)
      r=r&128?((r<<1)^0x171)&255:r<<1
    }
    constants.push(c)
  }
  let x=1,y=0
  for(let t=0;t<24;t++){offsets[x+5*y]=((t+1)*(t+2)/2)%64;[x,y]=[y,(2*x+3*y)%5]}
}
function permute(a){
  for(const constant of constants){
    const c=[0,1,2,3,4].map(x=>a[x]^a[x+5]^a[x+10]^a[x+15]^a[x+20])
    for(let x=0;x<5;x++){const d=c[(x+4)%5]^rotate(c[(x+1)%5],1);for(let y=0;y<25;y+=5)a[x+y]^=d}
    const b=new Array(25)
    for(let x=0;x<5;x++)for(let y=0;y<5;y++)b[y+5*((2*x+3*y)%5)]=rotate(a[x+5*y],offsets[x+5*y])
    for(let x=0;x<5;x++)for(let y=0;y<25;y+=5)a[x+y]=b[x+y]^(~b[(x+1)%5+y]&mask&b[(x+2)%5+y])
    a[0]^=constant
  }
}
export function keccak256(bytes){
  const rate=136,data=Buffer.alloc((Math.floor(bytes.length/rate)+1)*rate),state=new Array(25).fill(0n)
  data.set(bytes);data[bytes.length]^=1;data[data.length-1]^=128
  for(let at=0;at<data.length;at+=rate){for(let i=0;i<17;i++)state[i]^=data.readBigUInt64LE(at+8*i);permute(state)}
  const out=Buffer.alloc(32)
  for(let i=0;i<4;i++)out.writeBigUInt64LE(state[i],8*i)
  return out
}
export const namehash=name=>'0x'+name.split('.').reverse().reduce((node,label)=>keccak256(Buffer.concat([node,keccak256(Buffer.from(label))])),Buffer.alloc(32)).toString('hex')
