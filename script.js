let player;
let playlistData = JSON.parse(localStorage.getItem('playlistData') || '[]');
const playlist = document.getElementById('playlist');
const addBtn = document.getElementById('addBtn');
const videoURL = document.getElementById('videoURL');

addBtn.addEventListener('click', add);

function onYouTubeIframeAPIReady() {
  player = new YT.Player('player', { 
    height:'360', width:'640', videoId:'', 
    events: { 'onStateChange': onPlayerStateChange } 
  });

  setInterval(()=>{
    if(player && player.getVideoData().video_id){
      const vid = player.getVideoData().video_id;
      const video = playlistData.find(v=>v.id===vid);
      if(video) {
        video.progress = player.getCurrentTime();
        localStorage.setItem('playlistData', JSON.stringify(playlistData));
      }
    }
  }, 1000);
}

// Автоплей следующего видео
function onPlayerStateChange(event){
  if(event.data === YT.PlayerState.ENDED){
    const currentId = player.getVideoData().video_id;
    const idx = playlistData.findIndex(v=>v.id===currentId);
    if(idx >= 0 && idx < playlistData.length-1){
      playVideo(playlistData[idx+1].id);
    }
  }
}

// Восстанавливаем плейлист при загрузке
window.onload = function() {
  playlistData.forEach(video => createPlaylistItem(video.id, video.title));
};

function add() {
  const url = videoURL.value.trim();
  if(!url) return;
  const videoId = parseYouTubeID(url);
  if(!videoId) return alert("Неверная ссылка YouTube");

  const tempDiv = document.createElement('div');
  tempDiv.style.display = "none";
  document.body.appendChild(tempDiv);

  new YT.Player(tempDiv, {
    videoId: videoId,
    events: {
      'onReady': function(ev) {
        const data = ev.target.getVideoData();
        const title = data.title || "Неизвестное видео";
        ev.target.destroy();
        tempDiv.remove();

        playlistData.push({id: videoId, title: title, progress:0});
        localStorage.setItem('playlistData', JSON.stringify(playlistData));
        createPlaylistItem(videoId, title);
      }
    }
  });
  videoURL.value = '';
}

function parseYouTubeID(url) {
  let regex = /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
  let match = url.match(regex);
  return match ? match[1] : null;
}

function createPlaylistItem(videoId, title){
  const li = document.createElement('li');
  li.classList.add('playlist-item');

  const numberDiv = document.createElement('div');
  numberDiv.classList.add('number');
  numberDiv.textContent = playlist.children.length + 1;

  const img = document.createElement('img');
  img.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  const titleDiv = document.createElement('div');
  titleDiv.classList.add('title');
  titleDiv.textContent = title;

  li.appendChild(numberDiv);
  li.appendChild(img);
  li.appendChild(titleDiv);

  addSwipeToDelete(li, videoId);
  playlist.appendChild(li);
}

function addSwipeToDelete(item, videoId) {
  let startX=0, currentX=0, dragging=false, moved=false;

  item.addEventListener('touchstart', e=>{ startX=e.touches[0].clientX; dragging=true; moved=false; });
  item.addEventListener('touchmove', e=>{
    if(!dragging) return;
    currentX=e.touches[0].clientX;
    const deltaX=currentX-startX;
    if(deltaX<0){ item.style.transform=`translateX(${deltaX}px)`; if(Math.abs(deltaX)>10)moved=true; }
  });
  item.addEventListener('touchend', e=>{
    dragging=false;
    const deltaX=currentX-startX;
    if(deltaX < -150){ 
      item.classList.add('swipe-left'); 
      setTimeout(()=>{
        item.remove();
        playlistData = playlistData.filter(v=>v.id!==videoId);
        localStorage.setItem('playlistData', JSON.stringify(playlistData));
        renumberPlaylist();
      },300);
    } else { item.style.transform='translateX(0)'; if(!moved) playVideo(videoId); }
  });
  item.addEventListener('click', e=>{ if(!dragging) playVideo(videoId); });
}

function playVideo(videoId){
  Array.from(playlist.children).forEach(li=>li.classList.remove('active'));
  const activeItem = Array.from(playlist.children).find(li=>{
    const img = li.querySelector('img');
    return img && img.src.includes(videoId);
  });
  if(activeItem) activeItem.classList.add('active');

  playlistData = JSON.parse(localStorage.getItem('playlistData') || '[]');
  const video = playlistData.find(v=>v.id===videoId);
  const startTime = video ? video.progress : 0;

  const tryLoad = () => {
    if(player && player.loadVideoById){
      player.loadVideoById({ videoId: videoId, startSeconds: startTime });
    } else {
      setTimeout(tryLoad, 200);
    }
  }
  tryLoad();
}

function renumberPlaylist() {
  Array.from(playlist.children).forEach((li,i)=>{
    const numDiv = li.querySelector('.number');
    if(numDiv) numDiv.textContent = i+1;
  });
}