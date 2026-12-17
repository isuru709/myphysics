import test from 'node:test';
import assert from 'node:assert/strict';
import {videoSource as parse,videoData,videoAccess} from '../public/js/services/video-source.js';

test('YouTube share, live and shorts start times',()=>{
  for(const url of ['youtu.be/Abc_123-Xyz?t=1m30s','www.youtube.com/watch?v=Abc_123-Xyz&start=90',
    'm.youtube.com/shorts/Abc_123-Xyz#t=90','youtube.com/live/Abc_123-Xyz?t=90s']) {
    assert.equal(parse('https://'+url).src,'https://www.youtube-nocookie.com/embed/Abc_123-Xyz?playsinline=1&rel=0&start=90');
  }
  assert.throws(()=>parse('https://youtube.com/watch?v=abc'));
});
test('Drive resource keys and Vimeo unlisted links',()=>{
  assert.equal(parse('https://drive.google.com/file/d/abcd_123/view?resourcekey=key').src,'https://drive.google.com/file/d/abcd_123/preview?resourcekey=key');
  assert.throws(()=>parse('https://drive.google.com/drive/folders/abcd_123'));
  assert.equal(parse('https://vimeo.com/123456/abc').src,'https://player.vimeo.com/video/123456?h=abc');
});
test('Dailymotion routes stay on known hosts',()=>{
  assert.equal(parse('https://dai.ly/x89ab').src,'https://www.dailymotion.com/embed/video/x89ab');
  const url='https://geo.dailymotion.com/player/a123.html?video=x89ab';
  assert.equal(parse(url).src,url);
});
test('direct playback retains signed query and supports explicit media mode',()=>{
  for(const path of ['a.MP4','a.webm','a.m3u8','a.mov']) {
    const url='https://example.org/'+path+'?sig=123%2B4&token=abc';
    assert.equal(parse(url).type,'video');
    assert.equal(parse(url).src,url);
  }
  assert.equal(parse('https://example.org/media','direct').type,'video');
  assert.equal(parse('https://example.org/media.mp4','link').type,'link');
});
test('unknown websites never enter frames and insecure input fails',()=>{
  for(const url of ['https://youtube.com.example.org/watch?v=abcdefghijk','https://example.org','https://youtube.com:9000/embed/abcdefghijk'])assert.equal(parse(url).type,'link');
  for(const url of ['javascript:alert(1)','https://x@youtube.com','http://example.org/a.mp4','data:text/html,123',''])assert.throws(()=>parse(url));
});
test('lesson form validates labels, URLs and mode',()=>{
  const fields={title:' Waves ',category:' ',description:'',videoUrl:'https://example.org/a.mp4'};
  assert.equal(videoData(fields).title,'Waves');
  for(const patch of [{title:' '},{category:'a'.repeat(81)},{playback:'frame'},{videoUrl:'invalid'}])assert.throws(()=>videoData({...fields,...patch}));
});
test('publishing requires explicit access and exact batch assignment',()=>{
  const teacher={role:'instructor',assignedBatches:['2027'],canEditMarks:true};
  assert.equal(videoAccess(teacher,'2027'),false);
  teacher.canPostVideos=true;
  assert.equal(videoAccess(teacher,'2027'),true);
  assert.equal(videoAccess(teacher,'2028'),false);
  assert.equal(videoAccess({...teacher,role:'student'},'2027'),false);
  assert.equal(videoAccess({role:'admin'},'2027'),true);
});
