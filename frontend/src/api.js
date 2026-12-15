import Cookies from 'js-cookie'
export const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
const ACCESS='jwt_token', REFRESH='refresh_token'
export const getAccessToken=()=>Cookies.get(ACCESS)
export const getRefreshToken=()=>Cookies.get(REFRESH)
export const saveTokens=({access,refresh})=>{Cookies.set(ACCESS,access,{expires:1});Cookies.set(REFRESH,refresh,{expires:30})}
export const clearTokens=()=>{Cookies.remove(ACCESS);Cookies.remove(REFRESH)}
export async function apiFetch(path,options={}) {
  const headers={...(options.headers||{})}
  if(!(options.body instanceof FormData)) headers['Content-Type']='application/json'
  const token=getAccessToken()
  if(token) headers.Authorization=`Bearer ${token}`
  const response=await fetch(`${BASE_URL}${path}`,{...options,headers})
  if(response.status===204||response.status===205) return {ok:response.ok,status:response.status,data:null}
  const data=await response.json().catch(()=>({}))
  return {ok:response.ok,status:response.status,data}
}
export const getErrorMessage=data=>{
  if(data?.detail)return data.detail
  if(data && typeof data==='object') return Object.values(data).flat().join(' ')
  return 'Something went wrong'
}
