// 回复推荐（SlothTale）：SillyTavern 扩展。
// 让模型在回复末尾顺手写 3～5 条玩家能直接发送的下一条输入，放在 <!--sloth-actions … --> 块里；
// 显示时把块从正文拿掉，在最新一条回复下面变成按钮，点一下填进输入框；
// 发给模型的历史里也把块删掉，不会越积越长。
// 做法和 SlothTale 的「回复推荐」一样，不额外发请求。

const MODULE = 'sloth_action_suggestions';
const OPEN = '<!--sloth-actions';
const CLOSE = '-->';
const DEFAULT_INSTRUCTION = '在回复末尾另起一行，用 ' + OPEN + ' 开始，用 ' + CLOSE + ' 结束，两个标记各占一行。'
    + '中间用对话语言写 3～5 条贴合当前剧情与文风、玩家能直接发送的下一条输入，每行一条，一两句话，动作和台词都可以。'
    + '台词放进引号里直接说，不写「问她……」「告诉她……」这类转述。'
    + '各条走不同方向，如顺从、对抗、转移话题、试探，不要把同一个意思换几种说法。'
    + '不加编号，标记外不加任何相关说明。';
// 0.1.0 的默认指令。没改过指令的人升级后自动换成新的默认。
const OLD_DEFAULT = '在回复末尾另起一行，用 ' + OPEN + ' 开始，用 ' + CLOSE + ' 结束，两个标记各占一行。'
    + '中间用对话语言写 3～5 条贴合当前剧情与文风的下一步建议，每行一句玩家要做的动作或要说的话，'
    + '不加编号，标记外不加任何相关说明。';
// 建议用什么人称写：跟着玩家最近的写法，或者固定一种。
const STYLES = [['', '跟着我的写法'], ['i-you', '我 → 你'], ['i-them', '我 → 她/他'], ['third', '第三人称']];
// 只有这几种生成要带指令；后台总结（quiet）、代写（impersonate）、继续写（continue）都不带。
const WITH_INSTRUCTION = new Set(['normal', 'regenerate', 'swipe']);
const DEFAULTS = { enabled: true, instruction: DEFAULT_INSTRUCTION, style: '' };

const context = () => SillyTavern.getContext();
let generationType = 'normal';
let generating = false;

function settings() {
    const all = context().extensionSettings;
    all[MODULE] = Object.assign({}, DEFAULTS, all[MODULE] || {});
    if (typeof all[MODULE].instruction !== 'string' || !all[MODULE].instruction.trim()
        || all[MODULE].instruction === OLD_DEFAULT) {
        all[MODULE].instruction = DEFAULT_INSTRUCTION;
    }
    if (!STYLES.some(([value]) => value === all[MODULE].style)) all[MODULE].style = '';
    return all[MODULE];
}

// 解析规则与 SlothTale 相同：块必须在回复最后，开头标记后面紧跟换行；
// 名字更长的相似注释（比如卡自己的 <!--sloth-actions-x）当普通内容，不动。
function parse(raw, streaming = false) {
    if (typeof raw !== 'string') return { body: raw, items: [] };
    let body = '', start = 0, items = [];
    for (;;) {
        const at = raw.indexOf(OPEN, start);
        if (at < 0) break;
        const after = at + OPEN.length;
        body += raw.slice(start, at);
        if (after < raw.length && !/[\r\n]/.test(raw[after]) && !raw.startsWith(CLOSE, after)) {
            body += OPEN; start = after; continue;
        }
        const end = raw.indexOf(CLOSE, after);
        if (end < 0) return { body: body.trimEnd(), items: [] };
        items = raw.slice(after, end).split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean).slice(0, 5);
        start = end + CLOSE.length;
    }
    let tail = raw.slice(start);
    if (streaming) {
        const at = tail.lastIndexOf('<');
        if (at >= 0 && OPEN.startsWith(tail.slice(at))) tail = tail.slice(0, at);
    }
    if (start && !tail.trim()) return { body: body.trimEnd(), items };
    return { body: body + tail, items: [] };
}

// 和 SlothTale 一样：看玩家最近三条输入（去掉引号里的台词），猜是「我 → 你」「我 → 她/他」还是第三人称。
function inferStyle(chat, player, character) {
    const narrative = chat.filter(m => m.is_user && !m.is_system).slice(-3)
        .map(m => String(m.mes || '').replace(/“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"/g, ' ')).join('\n');
    const first = narrative.includes('我'), named = !!player && narrative.includes(player);
    const second = narrative.includes('你'), other = /她|他/.test(narrative) || (!!character && narrative.includes(character));
    if (first === named || second) return 'i-you';
    if (named) return 'third';
    return other ? 'i-them' : 'i-you';
}

function personLine(chat) {
    const ctx = context();
    const player = ctx.name1 || '玩家';
    const character = ctx.groupId ? '' : (ctx.name2 || '');
    const style = settings().style || inferStyle(chat || ctx.chat || [], player, character);
    const subject = style === 'third' ? player : '我';
    const object = style === 'i-you' ? '『你』' : (character ? '『' + character + '』或『她/他』' : '角色名或『她/他』');
    return '用『' + subject + '』指玩家（' + player + '），用' + object + '指' + (character ? '角色（' + character + '）' : '角色') + '。';
}

function applyInstruction(chat) {
    const { setExtensionPrompt, extensionPrompts } = context();
    const s = settings();
    // 位置 1 = 插在对话里；深度 0 = 最后一条消息之后；角色 0 = system。
    setExtensionPrompt(MODULE, s.enabled ? s.instruction + personLine(chat) : '', 1, 0, false, 0,
        () => settings().enabled && WITH_INSTRUCTION.has(generationType));
    if (!s.enabled && extensionPrompts) delete extensionPrompts[MODULE];
}

// 生成前的拦截：发给模型的历史里删掉所有建议块。传进来的是副本，不改存档。
globalThis.slothActionSuggestionsInterceptor = function (chat) {
    for (let i = 0; i < chat.length; i++) {
        const message = chat[i];
        if (!message || message.is_user || typeof message.mes !== 'string' || !message.mes.includes(OPEN)) continue;
        const { body } = parse(message.mes);
        if (body !== message.mes) chat[i] = { ...message, mes: body };
    }
    // 这时最新一条输入已经在 chat 里了（GENERATION_STARTED 时还没有），按它重算人称。
    applyInstruction(chat);
};

function lastReplyIndex() {
    const chat = context().chat;
    const index = chat.length - 1;
    const last = chat[index];
    if (!last || last.is_user || last.is_system) return -1;
    return index;
}

// 把正文里露出来的块藏掉：不同版本、不同 Markdown 设置下，注释可能被保留成注释节点，
// 也可能被转义成文字。两种都处理，只动这一条消息的显示，不改存档。
function hideBlock(textElement, streaming = false) {
    const walker = document.createTreeWalker(textElement, NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_TEXT);
    const doomed = [];
    let hiding = false;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.nodeType === Node.COMMENT_NODE) {
            if (node.data.startsWith('sloth-actions')) doomed.push(node);
            continue;
        }
        const text = node.data;
        if (!hiding) {
            const at = text.indexOf(OPEN);
            if (at < 0) continue;
            const end = text.indexOf(CLOSE, at + OPEN.length);
            node.data = text.slice(0, at) + (end >= 0 ? text.slice(end + CLOSE.length) : '');
            hiding = end < 0;
        } else {
            const end = text.indexOf(CLOSE);
            node.data = end >= 0 ? text.slice(end + CLOSE.length) : '';
            hiding = end < 0;
        }
    }
    doomed.forEach(node => node.remove());
    // 流式输出写到一半时，末尾可能先露出「<!--slo」这样的半截标记，也先藏起来。
    if (streaming) {
        const tail = document.createTreeWalker(textElement, NodeFilter.SHOW_TEXT);
        let last = null;
        for (let node = tail.nextNode(); node; node = tail.nextNode()) if (node.data.trim()) last = node;
        if (last) {
            const at = last.data.lastIndexOf('<');
            if (at >= 0 && OPEN.startsWith(last.data.slice(at).trimEnd())) last.data = last.data.slice(0, at);
        }
    }
    // 藏完以后空掉的段落也拿掉，免得留一块空白。
    for (const block of textElement.querySelectorAll('p')) {
        if (!block.textContent.trim() && !block.querySelector('img,video,audio,iframe')) block.remove();
    }
}

function fillInput(line) {
    const box = document.getElementById('send_textarea');
    if (!box) return;
    box.value += (box.value && !box.value.endsWith('\n') ? '\n' : '') + line;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.focus();
}

function render() {
    document.querySelectorAll('#chat .sloth-actions').forEach(group => group.remove());
    const chat = context().chat;
    for (const element of document.querySelectorAll('#chat .mes')) {
        const id = Number(element.getAttribute('mesid'));
        const message = chat[id];
        const text = element.querySelector('.mes_text');
        if (!message || message.is_user || !text || typeof message.mes !== 'string' || !message.mes.includes(OPEN)) continue;
        hideBlock(text);
    }
    if (!settings().enabled) return;
    const index = lastReplyIndex();
    if (index < 0) return;
    const { items } = parse(chat[index].mes);
    const element = document.querySelector(`#chat .mes[mesid="${index}"]`);
    const text = element?.querySelector('.mes_text');
    if (!items.length || !text) return;
    const group = document.createElement('div');
    group.className = 'sloth-actions';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '回复推荐');
    for (const line of items) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sloth-action menu_button';
        button.textContent = line;
        button.title = '填进输入框，改完再发';
        button.addEventListener('click', () => fillInput(line));
        group.append(button);
    }
    text.after(group);
}

let pending = 0;
function scheduleRender() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => render());
}

function settingsPanel() {
    const s = settings();
    const html = `
<div class="sloth-actions-settings">
  <div class="inline-drawer">
    <div class="inline-drawer-toggle inline-drawer-header">
      <b>回复推荐（SlothTale）</b>
      <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
    </div>
    <div class="inline-drawer-content">
      <label class="checkbox_label" for="sloth_actions_enabled">
        <input id="sloth_actions_enabled" type="checkbox">
        <span>在最新回复下显示回复推荐</span>
      </label>
      <div class="sloth-actions-help"><small>推荐跟主回复一起写出来，不额外发请求；每轮回复会长几行。点一条会填进输入框，改完再发。</small></div>
      <label class="sloth-actions-label" for="sloth_actions_style"><small>推荐用什么人称写</small></label>
      <select id="sloth_actions_style" class="text_pole"></select>
      <div class="sloth-actions-help"><small>「跟着我的写法」看你最近几条输入来定；猜错了就固定一种。</small></div>
      <label class="sloth-actions-label" for="sloth_actions_instruction"><small>给模型的指令</small></label>
      <textarea id="sloth_actions_instruction" class="text_pole textarea_compact" rows="5"></textarea>
      <div class="menu_button" id="sloth_actions_reset">恢复默认指令</div>
    </div>
  </div>
</div>`;
    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    if (!host) return;
    host.insertAdjacentHTML('beforeend', html);
    const enabled = document.getElementById('sloth_actions_enabled');
    const instruction = document.getElementById('sloth_actions_instruction');
    const style = document.getElementById('sloth_actions_style');
    for (const [value, label] of STYLES) style.add(new Option(label, value));
    style.value = s.style;
    style.addEventListener('change', () => {
        settings().style = style.value;
        context().saveSettingsDebounced();
        applyInstruction();
    });
    enabled.checked = s.enabled;
    instruction.value = s.instruction;
    enabled.addEventListener('change', () => {
        settings().enabled = enabled.checked;
        context().saveSettingsDebounced();
        applyInstruction();
        render();
    });
    instruction.addEventListener('input', () => {
        settings().instruction = instruction.value.trim() ? instruction.value : DEFAULT_INSTRUCTION;
        context().saveSettingsDebounced();
        applyInstruction();
    });
    document.getElementById('sloth_actions_reset').addEventListener('click', () => {
        settings().instruction = DEFAULT_INSTRUCTION;
        instruction.value = DEFAULT_INSTRUCTION;
        context().saveSettingsDebounced();
        applyInstruction();
    });
}

(function init() {
    const { eventSource, eventTypes } = context();
    settingsPanel();
    applyInstruction();
    // 酒馆每次换聊天都会清空所有扩展注入，所以每次生成前都重新挂一次指令。
    eventSource.on(eventTypes.GENERATION_STARTED, (type, _options, dryRun) => {
        if (!dryRun) { generationType = type || 'normal'; generating = true; }
        applyInstruction();
        if (!dryRun) document.querySelectorAll('#chat .sloth-actions').forEach(group => group.remove());
    });
    eventSource.on(eventTypes.CHAT_CHANGED, () => applyInstruction());
    for (const name of ['GENERATION_ENDED', 'GENERATION_STOPPED']) {
        if (eventTypes[name]) eventSource.on(eventTypes[name], () => { generating = false; });
    }
    for (const name of ['CHARACTER_MESSAGE_RENDERED', 'USER_MESSAGE_RENDERED', 'MESSAGE_SWIPED', 'MESSAGE_UPDATED',
        'MESSAGE_EDITED', 'MESSAGE_DELETED', 'CHAT_CHANGED', 'MORE_MESSAGES_LOADED', 'GENERATION_ENDED', 'GENERATION_STOPPED']) {
        if (eventTypes[name]) eventSource.on(eventTypes[name], scheduleRender);
    }
    // 流式输出时，块还没写完就会露出来。盯着最后一条消息的显示，一有变化就在画面刷新前藏掉。
    const chatElement = document.getElementById('chat');
    if (chatElement) {
        let busy = false;
        new MutationObserver(() => {
            if (busy) return;
            const text = chatElement.querySelector('.mes:last-child .mes_text');
            if (!text || !(text.textContent.includes('<') || text.innerHTML.includes('sloth-actions'))) return;
            busy = true;
            try { hideBlock(text, generating); } finally { busy = false; }
        }).observe(chatElement, { childList: true, subtree: true, characterData: true });
    }
    scheduleRender();
})();
