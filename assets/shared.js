// Shared helpers used across every game page.

function getHighScore(key) {
  return Number(localStorage.getItem('arcade90:' + key) || 0);
}

function setHighScore(key, value) {
  const current = getHighScore(key);
  if (value > current) {
    localStorage.setItem('arcade90:' + key, String(value));
    return true;
  }
  return false;
}

document.body.classList.add('crt');
