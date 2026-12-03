import { VP, watchHostWindow } from '../../../web/js/platform.js';
import { openTicketShare } from '../../../web/js/game/ticket-share.js';

const endings = __TICKET_DEMO_ENDINGS__;
const desk = document.getElementById('demoDesk');
const heading = document.getElementById('deskTitle');
const editions = document.getElementById('demoEditions');
const status = document.getElementById('demoStatus');

function showEditions() {
  desk.hidden = false;
  heading.textContent = '选一张结局票根';
  status.hidden = true;
  editions.hidden = false;
  heading.focus();
}

function view(id) {
  openTicketShare(id, endings[id], { onClose: showEditions, closeLabel: '换一张票根' });
  desk.hidden = true;
}

for (const id of Object.keys(endings)) {
  const ending = endings[id];
  const button = document.createElement('button');
  const number = document.createElement('b');
  number.textContent = ending.num;
  button.appendChild(number);
  button.appendChild(document.createTextNode(ending.title.zh));
  button.addEventListener('click', () => view(id));
  editions.appendChild(button);
}

const resize = () => VP.update();
resize();
window.addEventListener('resize', resize);
watchHostWindow(resize);
view('box');
