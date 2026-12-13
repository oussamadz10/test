try{var r=(new URLSearchParams(location.search).get('ref')||'').toUpperCase();if(/^[A-Z0-9]{4,12}$/.test(r))localStorage.setItem('cdRef',JSON.stringify({c:r,t:Date.now()}))}catch(e){}
