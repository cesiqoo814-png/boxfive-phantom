import { renderTicket, ticketLine } from './ticket-art.js';

let activeViewer;
let nativeTask;

function clientBuild(options) {
  return Math.floor(Number(options && options.miniToolEnv && options.miniToolEnv.buildVersion) / 1000) || 0;
}

function noteDraft(id, ending) {
  const name = ending.title.zh;
  const line = ticketLine(id);
  return {
    title: '我拿到了「' + name + '」的票根',
    content: line + '\n\n在《歌剧魅影开放世界》逛了五夜，我走到了「' + name + '」。如果你也来过这座剧院，你拿到的是哪张票？',
  };
}

function platformMessage(view, code) {
  if (code === 15503) return '今天的分享次数已用完，明天可以再试。';
  if (code === 15502) return '请在小红书 App 的全屏小工具里分享。模拟器可能无法打开这个面板。';
  if (code === 15501) return '小红书未能读取这张票根。请关闭预览后再试。';
  return view === 'share' ? '分享面板暂时无法打开，请稍后再试。' : '笔记编辑页暂时无法打开，请稍后再试。';
}

// Resolve after the artwork-only view has reached the display before asking the host
// for a share sheet. Outside XHS direct messages, the host takes a screenshot.
function afterPaint() {
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

export function openTicketShare(id, ending, options = {}) {
  if (!ending || !ending.title || !ending.title.zh) return;
  if (activeViewer) activeViewer();
  const previousFocus = document.activeElement;
  const root = document.createElement('section');
  root.className = 'ticket-share';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', '结局票根');
  root.innerHTML = `
    <div class="ticket-share__stage">
      <button type="button" class="ticket-share__paper" data-ticket="zoom" aria-label="查看票根大图">
        <canvas role="img"></canvas>
      </button>
    </div>
    <button type="button" class="ticket-share__return" data-ticket="back" hidden>← 返回票根</button>
    <aside class="ticket-share__aside">
      <div class="ticket-share__header">
        <h2>结局票根</h2><button type="button" class="ticket-share__close" data-ticket="close" aria-label="关闭票根预览">×</button>
      </div>
      <div class="ticket-share__scroll">
        <div class="ticket-share__tabs" role="group" aria-label="选择预览内容">
          <button type="button" data-ticket="share">分享给朋友</button>
          <button type="button" data-ticket="note">写一篇笔记</button>
        </div>
        <div class="ticket-share__share-body">
          <h3>朋友会收到这张票</h3>
          <p>发到小红书私信，朋友收到的就是这张结局票根。分享到站外时，小红书会用当前画面制作海报。</p>
        </div>
        <div class="ticket-share__note-body" hidden>
          <div class="ticket-share__copy-label">笔记草稿</div>
          <h3 class="ticket-share__note-title"></h3>
          <p class="ticket-share__note-copy"></p>
          <small>带上这张票根，标题和正文都可以在小红书里修改。</small>
        </div>
        <div class="ticket-share__actions">
          <button type="button" class="ticket-share__primary" data-ticket="native"></button>
          <button type="button" class="ticket-share__zoom" data-ticket="zoom">查看大图</button>
        </div>
        <p class="ticket-share__status" role="status" aria-live="polite"></p>
      </div>
    </aside>`;
  const host = document.getElementById('app') || document.body;
  const canvas = root.querySelector('canvas');
  canvas.setAttribute('aria-label', '歌剧魅影开放世界 · ' + ending.title.zh + '结局票根');
  const button = root.querySelector('[data-ticket="native"]');
  if (options.closeLabel) {
    const back = root.querySelector('[data-ticket="close"]');
    back.textContent = options.closeLabel;
    back.setAttribute('aria-label', options.closeLabel);
    back.classList.add('ticket-share__back');
  }
  const feedback = root.querySelector('.ticket-share__status');
  const draft = noteDraft(id, ending);
  root.querySelector('.ticket-share__note-title').textContent = draft.title;
  root.querySelector('.ticket-share__note-copy').textContent = draft.content;

  const xhs = window.xhs;
  const api = xhs && xhs.miniTool;
  let version = clientBuild(xhs && xhs.launchOptions);
  let view = options.initialView === 'note' ? 'note' : 'share';
  let ready = false;
  let closed = false;
  let image = '';
  let tempPath = '';
  let customStatus = '';
  let showcasing = false;

  function unavailable() {
    if (view === 'note') return api && typeof api.postNote === 'function' ? '' : '在小红书 App 里可以打开笔记编辑页。';
    if (!api || typeof api.share !== 'function') return '在小红书 App 的全屏小工具里可以打开分享面板。';
    if (version && version < 9530) return '请升级到小红书 9.53 或更高版本，再使用分享面板。';
    if (!version) return '当前无法确认客户端支持分享，可以先查看票根大图。';
    return '';
  }

  function update() {
    if (closed) return;
    const reason = unavailable();
    for (const type of ['share', 'note']) {
      root.querySelector('[data-ticket="' + type + '"]').setAttribute('aria-pressed', String(type === view));
      root.querySelector('.ticket-share__' + type + '-body').hidden = type !== view;
    }
    button.textContent = view === 'note' ? '去小红书写笔记' : '打开分享面板';
    button.disabled = !ready || Boolean(reason) || Boolean(nativeTask);
    feedback.textContent = customStatus || (!ready ? '正在排印票根…' : reason || (nativeTask ? '请先结束已打开的小红书面板。' : ''));
  }

  function fullImage(on, nativeCapture = false) {
    showcasing = on;
    root.classList.toggle('ticket-share--full', on);
    root.querySelector('[data-ticket="back"]').hidden = !on || nativeCapture;
    const paper = root.querySelector('.ticket-share__paper');
    paper.setAttribute('aria-label', on ? '返回票根预览' : '查看票根大图');
    if (on) paper.focus();
    else root.querySelector('[data-ticket="' + view + '"]').focus();
  }

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', keydown, true);
    document.removeEventListener('tickethostready', update);
    root.remove();
    activeViewer = null;
    image = ''; tempPath = '';
    if (previousFocus && previousFocus.isConnected && previousFocus.focus) previousFocus.focus();
    if (options.onClose) options.onClose();
  }

  // A tiny native share can use a data URI directly. Larger files use the
  // documented temporary file API to avoid passing the full image twice.
  async function imageRef() {
    if (tempPath) return tempPath;
    if (!image) image = canvas.toDataURL('image/png');
    if (image.length > 320000 && typeof api.writeTempFile === 'function') {
      try {
        const result = await api.writeTempFile({ data: image });
        if (result && result.filePath) tempPath = result.filePath;
      } catch (_) { /* Data URIs are also supported by both actions. */ }
    }
    return tempPath || image;
  }

  async function launch() {
    if (!ready || nativeTask || unavailable()) return;
    const mode = view;
    nativeTask = root;
    customStatus = mode === 'share' ? '正在打开分享面板…' : '正在打开笔记编辑页…';
    update();
    try {
      if (mode === 'share') {
        fullImage(true, true);
        await afterPaint();
      }
      if (closed || (mode === 'share' && !showcasing)) return;
      const url = await imageRef();
      if (closed || (mode === 'share' && !showcasing)) return;
      if (mode === 'share') {
        await api.share({ type: 'image', image_resource: url });
      } else {
        await api.postNote({ title: draft.title, content: draft.content, pageType: 'photo_publish', mediaInfo: { image_resources: [{ url }] } });
      }
      customStatus = '';
    } catch (err) {
      const cancelled = /cancel|取消/i.test(String(err && (err.errMsg || err.message) || ''));
      customStatus = cancelled ? '' : platformMessage(mode, Number(err && err.errCode));
    } finally {
      nativeTask = null;
      if (!closed) {
        if (showcasing) fullImage(false);
        update();
      }
      // A viewer can be closed and reopened while a native activity is pending.
      document.dispatchEvent(new Event('tickethostready'));
    }
  }

  function keydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (showcasing) fullImage(false); else close();
      return;
    }
    if (e.key !== 'Tab') return;
    const focusable = Array.from(root.querySelectorAll('button:not(:disabled)')).filter(b => b.offsetWidth && b.offsetHeight);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  root.addEventListener('click', e => {
    e.stopPropagation();
    const target = e.target.closest('button[data-ticket]');
    if (!target || target.disabled) return;
    const action = target.dataset.ticket;
    if (action === 'close') close();
    else if (action === 'back') fullImage(false);
    else if (action === 'zoom') { if (ready) fullImage(!showcasing); }
    else if (action === 'native') launch();
    else {
      view = action; customStatus = '';
      update();
    }
  });
  document.addEventListener('keydown', keydown, true);
  document.addEventListener('tickethostready', update);
  activeViewer = close;
  host.appendChild(root);
  root.querySelector('[data-ticket="' + view + '"]').focus();
  update();
  if (!version && api && typeof api.getLaunchOptions === 'function') {
    Promise.resolve().then(() => api.getLaunchOptions()).then(result => { version = clientBuild(result); update(); }, () => {});
  }
  const fonts = document.fonts;
  const typeReady = fonts && typeof fonts.load === 'function' ? Promise.all([
    fonts.load('600 40px NotoSerifSC', ending.title.zh + ticketLine(id)),
    fonts.load('italic 40px Cormorant'), fonts.load('20px Cinzel')
  ]).catch(() => {}) : Promise.resolve();
  typeReady.then(() => {
    if (closed) return;
    try {
      renderTicket(canvas, id, ending);
      ready = true;
    } catch (_) { customStatus = '票根排印失败，请关闭后重试。'; }
    update();
  });
  return close;
}
