import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('./',import.meta.url);
const cfg = JSON.parse(await readFile(new URL('config.json',root),'utf8'));
const token=process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN; preserving the existing public snapshot.'); process.exit(0); }
async function graphql(query,variables) {
  const res=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json','User-Agent':'profile-card-generator'},body:JSON.stringify({query,variables})});
  if (!res.ok) throw Error(`GitHub API: ${res.status}`);
  const result=await res.json();
  if (result.errors) throw Error(result.errors.map(e=>e.message).join('; '));
  return result.data;
}
const userQuery = `query($login:String!){
 user(login:$login) {
  followers{totalCount} following{totalCount}
  repositories(privacy:PUBLIC,ownerAffiliations:OWNER){totalCount}
  contributionsCollection {
   totalCommitContributions totalPullRequestContributions totalIssueContributions
   contributionCalendar { totalContributions weeks { contributionDays { date contributionCount weekday } } }
  }
 }
}`;
const reposQuery = `query($login:String!, $cursor:String){
 user(login:$login){repositories(first:100, after:$cursor,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false){
   pageInfo{hasNextPage endCursor}
   nodes{name stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}
 }}
}`;
try{
 const {user}=await graphql(userQuery,{login:cfg.username});
 if (!user) throw Error('Profile not found');
 const c=user.contributionsCollection, langs=new Map();
 let stars=0,cursor=null;
 do{
   const r=(await graphql(reposQuery,{login:cfg.username,cursor})).user.repositories;
   for(const repo of r.nodes) {
     stars+=repo.stargazerCount;
     for(const edge of repo.languages.edges){const l=langs.get(edge.node.name)||{name:edge.node.name,bytes:0,color:edge.node.color}; l.bytes+=edge.size; langs.set(l.name,l);}
   }
   cursor=r.pageInfo.hasNextPage?r.pageInfo.endCursor:null;
 }while(cursor);
 const next={
   source:'GitHub GraphQL public data',publicRepos:user.repositories.totalCount,followers:user.followers.totalCount,following:user.following.totalCount,
   stars,commits:c.totalCommitContributions,pullRequests:c.totalPullRequestContributions,issues:c.totalIssueContributions,
   totalContributions:c.contributionCalendar.totalContributions,days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays),
   languages:[...langs.values()].sort((a,b)=>b.bytes-a.bytes)
 };
 await writeFile(new URL('data.json',root),JSON.stringify(next,null,2)+'\n');
 console.log('Updated public profile data.');
} catch(err){ console.error('Public data refresh failed:',err.message); process.exitCode=1; }
