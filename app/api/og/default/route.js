import {ImageResponse} from 'next/og';
export const dynamic = 'force-static';
const size={width:1200,height:630};
export function GET(){return new ImageResponse(<div style={{display:'flex',width:'100%',height:'100%',flexDirection:'column',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,#443578,#10152c)',color:'white'}}><div style={{fontSize:32,letterSpacing:5}}>TABRIKUZ</div><div style={{fontSize:115,color:'#d8caff',fontWeight:700}}>2027</div><div style={{fontSize:50}}>Yangi yil muborak!</div><div style={{fontSize:28,marginTop:25}}>Bir tilak. Ming quvonch.</div></div>,size)}
