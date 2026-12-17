import { secureURL } from './access.js';

function seconds(raw) {
  if (!raw) return 0;
  const m = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
  if (!m) return 0;
  const n = Number(m[1]||0)*3600 + Number(m[2]||0)*60 + Number(m[3]||0);
  return Number.isSafeInteger(n) ? n : 0;
}

// Only generated URLs for known providers may enter an iframe.
// Direct videos use the browser's media decoder, including extensionless CDN links.
export function videoSource(value,mode='auto') {
  const url=secureURL(typeof value==='string'?value.trim():'');
  if (!url || url.length>2048 || url.includes('\\')) throw Error('Enter a valid HTTPS video link.');
  const u=new URL(url);
  const host=u.hostname.replace(/^www\./,'');
  const path=u.pathname.replace(/\/+$/,'');
  const param=k=>u.searchParams.get(k);
  const base={url,host:u.host};
  const frame=(label,src)=>({...base,label,src,type:'frame'});
  const external={...base,label:'External link',type:'link'};
  if (mode==='link') return external;
  if (mode==='direct' || /\.(mp4|webm|m4v|ogv|ogg|mov|m3u8)$/i.test(path)) {
    return {...base,type:'video',src:url,label:/\.m3u8$/i.test(path)?'HLS stream':'Direct video'};
  }
  if(u.port) return external;
  if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com','youtu.be'].includes(host)) {
    const id=host==='youtu.be'?path.slice(1):path==='/watch'?param('v'):
      path.match(/^\/(?:shorts|embed|live|v)\/([^/]+)$/)?.[1];
    if(!/^[a-zA-Z0-9_-]{11}$/.test(id||'')) throw Error('Use a YouTube video link with a valid video ID.');
    const start=seconds(param('start')||param('t')||new URLSearchParams(u.hash.slice(1)).get('t'));
    const src='https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0'+(start?'&start='+start:'');
    return {...frame('YouTube',src),thumb:'https://i.ytimg.com/vi/'+id+'/mqdefault.jpg'};
  }
  if(host==='drive.google.com') {
    const id=path.match(/^\/file\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/(?:view|preview|edit))?$/)?.[1] ||
      (['/open','/uc'].includes(path)?param('id'):null);
    if(!/^[\w-]{5,200}$/.test(id||'')) throw Error('Use a Google Drive file link, not a folder.');
    const key=param('resourcekey');
    return frame('Google Drive','https://drive.google.com/file/d/'+id+'/preview'+(key?'?resourcekey='+encodeURIComponent(key):''));
  }
  if(host==='vimeo.com'||host==='player.vimeo.com') {
    const m=path.match(/^\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d+)(?:\/([\w-]+))?$/);
    if(!m) throw Error('Use the Vimeo link for one video.');
    const hash=param('h')||m[2];
    return frame('Vimeo','https://player.vimeo.com/video/'+m[1]+(hash?'?h='+encodeURIComponent(hash):''));
  }
  if(['dailymotion.com','dai.ly','geo.dailymotion.com'].includes(host)) {
    const player=host==='geo.dailymotion.com' && path.match(/^\/player\/([\w-]+)\.html$/);
    const id=player?param('video'):host==='dai.ly'?path.slice(1):path.match(/^\/(?:embed\/)?video\/([a-zA-Z0-9]+)(?:_.*)?$/)?.[1];
    if(!/^[a-zA-Z0-9]+$/.test(id||'')) throw Error('Use a Dailymotion video link.');
    return frame('Dailymotion',player?'https://geo.dailymotion.com/player/'+player[1]+'.html?video='+id:
      'https://www.dailymotion.com/embed/video/'+id);
  }
  return external;
}

export function videoData(values) {
  const title=values.title.trim(), category=values.category.trim(), description=values.description.trim();
  const playback=values.playback||'auto';
  if(!['auto','direct','link'].includes(playback)) throw Error('Choose a playback mode.');
  if(!title || title.length>160) throw Error('Enter a title of up to 160 characters.');
  if(category.length>80 || description.length>4000) throw Error('Shorten the topic or description.');
  const source=videoSource(values.videoUrl,playback);
  return {title,description,category,videoUrl:source.url,playback};
}

export function videoAccess(profile,batch) {
  return profile.role==='admin' || (['instructor','sub-teacher'].includes(profile.role) &&
    profile.canPostVideos===true && Array.isArray(profile.assignedBatches) && profile.assignedBatches.includes(batch));
}
