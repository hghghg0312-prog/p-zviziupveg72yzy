/* ============================================================
   공공 ARCHIVE — client app (hash router, 3-step drill-down)
   Home (works) → Work (characters) → Character (verbatim text)
   ============================================================ */
(function () {
  'use strict';

  const DATA = window.ARCHIVE;
  const app = document.getElementById('app');

  const ACCENT_RGB = {
    rose: '255, 93, 162',
    silver: '199, 210, 254',
    violet: '167, 139, 250',
  };

  const worksById = new Map(DATA.works.map((w) => [w.id, w]));
  const charsById = new Map(DATA.characters.map((c) => [c.id, c]));
  const charsByWork = new Map();
  DATA.works.forEach((w) => charsByWork.set(w.id, w.characters.map((id) => charsById.get(id)).filter(Boolean)));

  const state = {
    filter: 'all',
    charQuery: '',
    charWork: 'all',
    workLang: 'kr',
    route: null,
  };

  /* ---------------- helpers ---------------- */
  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const rgb = (accent) => ACCENT_RGB[accent] || ACCENT_RGB.silver;

  const badgeLabel = (safety) => (safety === 'safe' ? 'SAFE' : safety === 'unsafe' ? '19+' : 'SAFE · 19+');
  const badgeForWork = (w) => `<span class="badge ${w.safety}">${badgeLabel(w.safety)}</span>`;
  const badgeForChar = (c) => `<span class="badge ${c.safe ? 'safe' : 'unsafe'}">${c.safe ? 'SAFE' : '19+'}</span>`;

  const workFilterMatch = (w, f) => {
    if (f === 'all') return true;
    if (f === 'safe') return w.safeCount > 0;
    if (f === 'unsafe') return w.unsafeCount > 0;
    if (f === 'fantasy') return w.cats.includes('fantasy');
    if (f === 'modern') return w.cats.includes('modern');
    return true;
  };

  const charGenres = (w) => w.tags.slice(0, 3);

  function renderDescText(text, lang) {
    const cls = lang === 'zh' ? 'verbatim lang-zh' : 'verbatim';
    return `<pre class="${cls}">${esc(text)}</pre>`;
  }

  /* ---------------- cards ---------------- */
  function workCard(w) {
    const genres = charGenres(w)
      .map((t) => `<span class="genre">${esc(t)}</span>`)
      .join('<span class="sep">·</span>');
    return `
      <a class="work-card" href="#/work/${w.id}" style="--accent-rgb:${rgb(w.accent)}" aria-label="${esc(w.display)} — 작품 보기">
        <div class="card-media">
          <img src="${w.cover}" alt="${esc(w.display)} 커버" loading="lazy" decoding="async">
          ${badgeForWork(w)}
          <span class="chip-count">${w.count} CHARACTER${w.count > 1 ? 'S' : ''}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(w.display)}</h3>
          <div class="card-meta">${genres}</div>
        </div>
      </a>`;
  }

  function charCard(ch, ctx) {
    const from = ctx && ctx.from ? `?from=${encodeURIComponent(ctx.from)}` : '';
    const showWork = ctx && ctx.showWork;
    const ed = ch.edition === 'tw' ? 'tw' : 'kr';
    const edLabel = ed === 'tw' ? '繁中' : 'KR';
    let meta;
    if (ch.roleTag && !showWork) {
      meta = `<span class="accent-text">${esc(ch.roleTag)}</span><span class="sep">·</span><span>${esc(ch.chats)}</span>`;
    } else if (showWork) {
      meta = `<span class="genre">${esc(ch.workDisplay)}</span><span class="sep">·</span><span>${esc(ch.chats)}</span>`;
    } else {
      meta = `<span class="genre">대화 ${esc(ch.chats)}</span><span class="sep">·</span><span>${ch.likes.toLocaleString('ko-KR')} ♥</span>`;
    }
    const sub = showWork && ch.roleTag ? `<div class="card-genres">${esc(ch.roleTag)}</div>` : '';
    return `
      <a class="char-card" data-edition="${ed}" href="#/character/${ch.id}${from}" style="--accent-rgb:${rgb(ch.accent)}" aria-label="${esc(ch.name)} — 캐릭터 보기 (${edLabel})">
        <div class="card-media">
          <img src="${ch.art}" alt="${esc(ch.name)}" loading="lazy" decoding="async">
          ${badgeForChar(ch)}
          <span class="edition-badge ${ed}">${edLabel}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(ch.name)}</h3>
          <div class="card-meta">${meta}</div>
          ${sub}
        </div>
      </a>`;
  }

  /* ---------------- views ---------------- */
  function renderHome() {
    const total = DATA.works.length;
    const counts = {
      all: total,
      safe: DATA.works.filter((w) => workFilterMatch(w, 'safe')).length,
      unsafe: DATA.works.filter((w) => workFilterMatch(w, 'unsafe')).length,
      fantasy: DATA.works.filter((w) => workFilterMatch(w, 'fantasy')).length,
      modern: DATA.works.filter((w) => workFilterMatch(w, 'modern')).length,
    };
    const pills = [
      ['all', 'ALL', ''],
      ['safe', 'SAFE', 'safe'],
      ['unsafe', '19+ / UNSAFE', 'unsafe'],
      ['fantasy', 'FANTASY', 'fantasy'],
      ['modern', 'MODERN / NOIR', 'modern'],
    ];
    return `
      <section class="hero">
        <p class="hero-overline">ARCHIVE OF WORKS &amp; CHARACTERS</p>
        <div class="hero-main">
          <h1 class="hero-title">${esc(DATA.meta.brand)}</h1>
          <div class="hero-side">
            <p class="hero-tagline">${esc(DATA.meta.tagline)}</p>
            <dl class="hero-stats">
              <div><dt>WORKS</dt><dd>${DATA.meta.worksCount}</dd></div>
              <div><dt>CHARACTERS</dt><dd>${DATA.meta.charactersCount}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <div class="filter-bar">
        <div class="pills" role="tablist" aria-label="작품 분류 필터">
          ${pills
            .map(
              ([key, label, dot]) =>
                `<button type="button" class="pill${state.filter === key ? ' is-active' : ''}" data-filter="${key}" role="tab" aria-selected="${state.filter === key}">${
                  dot ? `<span class="pill-dot" aria-hidden="true"></span>` : ''
                }${esc(label)}<span class="pill-num" style="opacity:.55;margin-left:2px">${counts[key]}</span></button>`
            )
            .join('')}
        </div>
        <span class="filter-count" id="workCount"></span>
      </div>

      <section class="grid works-grid" id="worksGrid" aria-live="polite"></section>
    `;
  }

  function fillHomeGrid() {
    const grid = document.getElementById('worksGrid');
    const countEl = document.getElementById('workCount');
    if (!grid) return;
    const list = DATA.works.filter((w) => workFilterMatch(w, state.filter));
    grid.innerHTML = list.length
      ? list.map(workCard).join('')
      : `<div class="empty-grid">조건에 맞는 작품이 없습니다.</div>`;
    if (countEl) countEl.innerHTML = `SHOWING <b>${list.length}</b> / ${DATA.works.length} WORKS`;
  }

  function workDesc(w) {
    const hasTw = !!(w.tw && w.tw.main && w.tw.main.length);
    if (!hasTw) {
      return w.intro
        ? `
        <details class="fold">
          <summary><span class="fold-label">${esc(w.intro.label)}</span><span class="fold-hint">펼쳐 보기</span></summary>
          <div class="fold-body">
            ${renderDescText(w.intro.text, w.intro.lang)}
            ${w.intro.note ? `<p class="verbatim-note">※ ${esc(w.intro.note)}</p>` : ''}
          </div>
        </details>`
        : '';
    }
    const krOn = state.workLang !== 'zh';
    const krPanel = w.intro
      ? `
        <section class="work-desc-panel work-desc-panel-kr" id="workDescKr" data-desc-panel="kr" role="tabpanel" aria-labelledby="workTabKr"${krOn ? '' : ' hidden'}>
          <div class="work-desc-head">
            <span class="work-desc-kicker">${esc(w.intro.label)} · KR</span>
            <h2 class="work-desc-title">${esc(w.display)}</h2>
          </div>
          ${renderDescText(w.intro.text, w.intro.lang)}
          ${w.intro.note ? `<p class="verbatim-note">※ ${esc(w.intro.note)}</p>` : ''}
        </section>`
      : '';
    const twPanel = `
        <section class="work-desc-panel work-desc-panel-zh" id="workDescTw" data-desc-panel="zh" role="tabpanel" aria-labelledby="workTabTw"${krOn ? ' hidden' : ''}>
          <div class="work-desc-head">
            <span class="work-desc-kicker">繁體中文 作品介紹</span>
            <h2 class="work-desc-title">${esc(w.tw.title || '')}</h2>
          </div>
          ${w.tw.main
            .map(
              (b, i) => `
          <div class="zh-part">
            ${i > 0 ? `<p class="zh-part-label">${esc(b.label)}</p>` : ''}
            ${renderDescText(b.text, b.lang || 'zh')}
          </div>`
            )
            .join('')}
          ${w.tw.note ? `<p class="verbatim-note">※ ${esc(w.tw.note)}</p>` : ''}
        </section>`;
    return `
        <div class="work-desc">
          <div class="desc-tabs" role="tablist" aria-label="작품 소개 언어">
            <button type="button" class="lang-tab${krOn ? ' is-active' : ''}" id="workTabKr" data-work-lang="kr" role="tab" aria-selected="${krOn}" aria-controls="workDescKr">KR</button>
            <button type="button" class="lang-tab lang-tab-zh${krOn ? '' : ' is-active'}" id="workTabTw" data-work-lang="zh" role="tab" aria-selected="${!krOn}" aria-controls="workDescTw">繁中</button>
          </div>
          ${krPanel}
          ${twPanel}
        </div>`;
  }

  function renderWork(id) {
    const w = worksById.get(id);
    if (!w) return renderNotFound();
    const cast = charsByWork.get(w.id) || [];
    const shortLine = w.short ? `<p class="work-short">${esc(w.short)}</p>` : '';
    const breakdown =
      w.safety === 'mixed'
        ? `<span class="stat"><b>${w.safeCount} SAFE · ${w.unsafeCount} 19+</b><span>등급 구성</span></span>`
        : '';
    const twCover = w.tw && w.tw.cover ? w.tw.cover : '';
    const posterAttrs = twCover
      ? ` data-cover-kr="${w.cover}" data-cover-tw="${twCover}" data-title-kr="${esc(w.display)}" data-title-tw="${esc(w.tw.title || w.display)}"`
      : '';
    return `
      <div class="view-top">
        <a class="back-link" href="#/"><span class="arrow">←</span> 목록으로</a>
        <span class="view-crumb"><a href="#/">WORKS</a><span>/</span>${String(w.idx).padStart(2, '0')}</span>
      </div>

      <section class="work-head" style="--accent-rgb:${rgb(w.accent)}">
        <div class="work-poster"><img src="${w.cover}" alt="${esc(w.display)} 커버"${posterAttrs}></div>
        <div class="work-info">
          <p class="work-overline">WORK · ${String(w.idx).padStart(2, '0')}</p>
          <h1 class="work-title">${esc(w.display)}</h1>
          <div class="chip-row">
            <span class="chip chip-badge">${badgeLabel(w.safety)}</span>
            ${w.tags.map((t) => `<span class="chip chip-tag">${esc(t)}</span>`).join('')}
          </div>
          <div class="stat-row">
            <span class="stat"><b>${w.count}</b><span>CHARACTER${w.count > 1 ? 'S' : ''}</span></span>
            <span class="stat"><b>${esc(w.messages)}</b><span>CONVERSATIONS</span></span>
            <span class="stat"><b>${w.likes.toLocaleString('ko-KR')}</b><span>LIKES</span></span>
            ${breakdown}
          </div>
          ${shortLine}
          ${workDesc(w)}
        </div>
      </section>

      <div class="section-head" style="--accent-rgb:${rgb(w.accent)}">
        <h2 class="section-title">CHARACTERS</h2>
        <span class="section-note">${cast.length} CHARACTER${cast.length > 1 ? 'S' : ''} IN THIS WORK</span>
      </div>
      <div class="grid char-grid" style="--accent-rgb:${rgb(w.accent)}">
        ${cast.map((c) => charCard(c, { from: `work:${w.id}` })).join('')}
      </div>
    `;
  }

  function castCard(c, accent) {
    const img = c.img
      ? `<img src="${c.img}" alt="${esc(c.name)}" loading="lazy" decoding="async">`
      : `<div class="monogram"><span>${esc((c.name || '·').replace(/^[「『♥~·\s]+/, '').slice(0, 1) || '·')}</span></div>`;
    const fields = c.fields
      .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
      .join('');
    return `
      <details class="cast-card" style="--accent-rgb:${rgb(accent)}">
        <summary>
          <div class="cast-media">${img}</div>
          <div class="cast-meta">
            <h3 class="cast-name">${esc(c.name)}</h3>
            ${c.role ? `<p class="cast-role">${esc(c.role)}</p>` : ''}
            <span class="cast-toggle">설명 보기</span>
          </div>
        </summary>
        <div class="cast-detail">
          <dl class="fields">${fields}</dl>
        </div>
      </details>`;
  }

  function renderCharacter(id, from) {
    const ch = charsById.get(id);
    if (!ch) return renderNotFound();
    const w = worksById.get(ch.workId);
    const accentRgb = rgb(ch.accent);
    const d = ch.desc;
    const ed = ch.edition === 'tw' ? 'tw' : 'kr';
    const edLabel = ed === 'tw' ? '繁中' : 'KR';
    const pair = ch.pairId ? charsById.get(ch.pairId) : null;
    const fromQ = from ? `?from=${encodeURIComponent(from)}` : '';
    const pairHref = pair ? `#/character/${encodeURIComponent(pair.id)}${fromQ}` : '';
    const workChip = ed === 'tw' && w.tw && w.tw.title ? w.tw.title : w.display;
    const backHref = from === 'characters' ? '#/characters' : `#/work/${ch.workId}`;
    const backLabel = from === 'characters' ? '캐릭터 목록으로' : `${w.display}으로 돌아가기`;

    let body = '';
    if (d) {
      const blocks = [];
      (d.main || []).forEach((b) => {
        blocks.push(`
          <section class="desc-block">
            <h2 class="desc-label">${esc(b.label)}${b.lang === 'zh' ? '<span class="lang-tag lang-tag-zh">繁體中文</span>' : ''}</h2>
            <div class="verbatim-panel">${renderDescText(b.text, b.lang)}</div>
            ${b.note ? `<p class="verbatim-note">※ ${esc(b.note)}</p>` : ''}
          </section>`);
      });
      if (d.setting) {
        blocks.push(`
          <section class="desc-block">
            <h2 class="desc-label">${esc(d.setting.label)}</h2>
            <details class="fold">
              <summary><span class="fold-label">${esc(d.setting.label)}</span><span class="fold-hint">펼쳐 보기</span></summary>
              <div class="fold-body">${renderDescText(d.setting.text, d.setting.lang)}</div>
            </details>
          </section>`);
      }
      body += blocks.join('');

      if (d.cast && d.cast.length) {
        body += `
          <section class="desc-block">
            <div class="section-head" style="--accent-rgb:${accentRgb}">
              <h2 class="section-title">CAST</h2>
              <span class="section-note">${d.cast.length} CHARACTER${d.cast.length > 1 ? 'S' : ''}</span>
            </div>
            <div class="cast-grid">${d.cast.map((c) => castCard(c, ch.accent)).join('')}</div>
          </section>`;
      }

      if (d.prologue) {
        const plang = (d.main && d.main[0] && d.main[0].lang) || 'ko';
        body += `
          <section class="desc-block">
            <details class="fold">
              <summary><span class="fold-label">${esc(d.prologue.label)}</span><span class="fold-hint">원문 펼쳐 보기</span></summary>
              <div class="fold-body">${renderDescText(d.prologue.text, plang)}</div>
            </details>
          </section>`;
      }

      if (d.commands && d.commands.length) {
        body += `
          <section class="desc-block">
            <h2 class="desc-label">COMMANDS · 단축어</h2>
            <div class="cmds">
              ${d.commands
                .map((c) => `<div class="cmd-row"><span class="cmd-name">${esc(c.name)}</span><span class="cmd-desc">${esc(c.desc)}</span></div>`)
                .join('')}
            </div>
          </section>`;
      }

      body += `
        <p class="source-note"><strong>원문 그대로 수록</strong> · 내용은 편집 없이 옮겼습니다.<br>${esc(d.note || '')}</p>`;
    } else {
      body = `
        <div class="empty-state" style="--accent-rgb:${accentRgb}">
          <p class="empty-kicker">DESCRIPTION NOT YET ARCHIVED</p>
          <h2>상세 소개는 아직 아카이브에 수록되지 않았습니다.</h2>
          <p>이 캐릭터는 공개 목록에 기록된 작품의 캐릭터입니다. 캐릭터 소개의 원문이 아직 아카이브에 보관되어 있지 않아, 공개된 기본 정보만 보여 드립니다. 소개 문구를 지어내지 않고, 원문이 준비되는 대로 원문 그대로 수록합니다.</p>
          <a class="empty-back" href="${backHref}">← ${esc(backLabel)}</a>
        </div>`;
    }

    return `
      <div class="view-top" style="--accent-rgb:${accentRgb}">
        <a class="back-link" href="${backHref}"><span class="arrow">←</span> ${esc(backLabel)}</a>
        <span class="view-crumb"><a href="#/">WORKS</a><span>/</span><a href="#/work/${ch.workId}">${esc(workChip)}</a><span>/</span>${String(ch.idx).padStart(2, '0')}</span>
      </div>

      <section class="char-head" style="--accent-rgb:${accentRgb}">
        <div class="char-poster"><img src="${ch.art}" alt="${esc(ch.name)} 포스터"><span class="edition-badge ${ed}">${edLabel}</span></div>
        <div class="char-info">
          <p class="char-overline">
            <a href="#/work/${ch.workId}">${esc(workChip)}</a>
            <span class="slash">/</span>
            <span>CHARACTER ${String(ch.idx).padStart(2, '0')} · ${edLabel}</span>
          </p>
          <h1 class="char-name">${esc(ch.name)}</h1>
          ${ch.roleTag ? `<p class="char-role">${esc(ch.roleTag)}</p>` : ''}
          <div class="chip-row">
            <span class="chip chip-badge">${ch.safe ? 'SAFE' : '19+'}</span>
            <span class="chip chip-edition ${ed}">${edLabel}</span>
            <span class="chip">${esc(workChip)}</span>
            ${pair ? `<a class="chip chip-pair" href="${pairHref}" data-pair-jump="${pair.id}">${ed === 'tw' ? 'KR 보기' : '繁中 보기'} <span class="chip-arrow" aria-hidden="true">→</span></a>` : ''}
          </div>
          <div class="stat-row">
            <span class="stat"><b>${esc(ch.chats)}</b><span>CONVERSATIONS</span></span>
            <span class="stat"><b>${ch.likes.toLocaleString('ko-KR')}</b><span>LIKES</span></span>
            <span class="stat"><b>${d ? (d.cast && d.cast.length ? d.cast.length : '—') : '—'}</b><span>CAST LISTED</span></span>
          </div>
        </div>
      </section>

      <div class="desc-wrap" style="--accent-rgb:${accentRgb}">${body}</div>
    `;
  }

  function renderCharactersIndex() {
    const workOpts = DATA.works
      .map((w) => `<option value="${w.id}"${state.charWork === w.id ? ' selected' : ''}>${esc(w.display)} (${w.count})</option>`)
      .join('');
    return `
      <section class="index-head">
        <p class="overline">CHARACTERS · ${DATA.characters.length}</p>
        <h1 class="index-title">인물 색인</h1>
        <p class="index-sub">모든 공개 작품의 캐릭터를 한자리에서. 이름이나 작품, 키워드로 찾아보세요. 대만 서버로 옮긴 캐릭터는 KR·繁中 두 장으로 나란히 놓입니다.</p>
        <div class="search-row">
          <label class="search-field">
            <input id="charSearch" type="search" placeholder="이름 · 작품 · 키워드 검색" autocomplete="off" value="${esc(state.charQuery)}" aria-label="캐릭터 검색">
          </label>
          <select id="charWork" class="work-select" aria-label="작품으로 거르기">
            <option value="all"${state.charWork === 'all' ? ' selected' : ''}>ALL WORKS</option>
            ${workOpts}
          </select>
        </div>
        <p class="index-count" id="charCount"></p>
      </section>
      <section class="grid char-grid char-index-grid" id="allCharGrid" aria-live="polite"></section>
    `;
  }

  function fillCharIndex() {
    const grid = document.getElementById('allCharGrid');
    const countEl = document.getElementById('charCount');
    if (!grid) return;
    const q = state.charQuery.trim().toLowerCase();
    const list = DATA.characters.filter((c) => {
      if (state.charWork !== 'all' && c.workId !== state.charWork) return false;
      if (!q) return true;
      const hay = [c.name, c.workName, c.workDisplay, c.roleTag || '', c.safe ? 'safe' : '19+ unsafe'].join(' ').toLowerCase();
      return hay.includes(q);
    });
    grid.innerHTML = list.length
      ? list.map((c) => charCard(c, { from: 'characters', showWork: true })).join('')
      : `<div class="empty-grid">조건에 맞는 캐릭터가 없습니다.</div>`;
    if (countEl) countEl.innerHTML = `SHOWING <b>${list.length}</b> / ${DATA.characters.length} CHARACTERS`;
  }

  function renderGuide() {
    const items = [
      ['01', '수록 기준', '이 아카이브에는 공개된 작품과 캐릭터만 수록되어 있습니다. 비공개 초안이나 검수 중인 항목은 다루지 않습니다.'],
      ['02', '등급 표기', 'SAFE는 모든 캐릭터가 건전한 등급인 작품, 19+는 성인 등급 캐릭터가 포함된 작품, SAFE · 19+는 두 등급이 함께 있는 작품을 뜻합니다.'],
      ['03', '소개 원문', '캐릭터를 열면 보관된 소개 원문이 편집 없이 그대로 펼쳐집니다. 원문이 아직 보관되지 않은 캐릭터는 문구를 지어내지 않고 안내만 표시합니다. 대만 서버로 옮긴 작품은 작품 소개 위의 KR / 繁中 스위치로 한국어판과 繁體中文版을 오가며 볼 수 있고, 대만 서버로 옮긴 캐릭터는 KR 카드와 繁中 카드로 나란히 놓여 각 판본의 언어로 된 원문만 보여 줍니다. 캐릭터 화면 머리의 繁中 보기 / KR 보기로 두 판본을 바로 오갈 수 있습니다.'],
      ['04', '등장인물', '캐릭터 상세의 CAST는 작품 설정 원문에 기록된 등장인물의 이름·외형·성격 등을 원문 그대로 옮긴 것입니다. 가로로 놓인 카드를 누르면 설명이 펼쳐집니다.'],
      ['05', '수치', '작품과 캐릭터의 대화 수와 좋아요는 2026. 12. 29. 공개 목록 기준입니다.'],
      ['06', '열람 방법', '작품을 누르면 그 안의 캐릭터가 보이고, 캐릭터를 누르면 소개가 열립니다. 각 화면의 뒤로 가기로 언제든 이전 단계로 돌아갈 수 있습니다.'],
    ];
    return `
      <section class="guide-wrap" style="--accent-rgb:${rgb('silver')}">
        <p class="overline">GUIDE</p>
        <h1 class="guide-title">열람 안내</h1>
        <p class="guide-lead">공공의 공개 작품과 캐릭터를 한 곳에 모은 아카이브입니다. 작품에서 인물로, 인물에서 원문으로 이어지는 세 단계로 열람하세요.</p>
        <div class="guide-list">
          ${items
            .map(
              ([n, t, p]) => `
            <div class="guide-item">
              <span class="guide-num">${n}</span>
              <div><h2>${esc(t)}</h2><p>${esc(p)}</p></div>
            </div>`
            )
            .join('')}
        </div>
      </section>
    `;
  }

  function renderNotFound() {
    return `
      <div class="view-top"><a class="back-link" href="#/"><span class="arrow">←</span> 목록으로</a></div>
      <div class="empty-state" style="--accent-rgb:${rgb('silver')}">
        <p class="empty-kicker">NOT FOUND</p>
        <h2>찾으시는 항목이 없습니다.</h2>
        <p>주소가 바뀌었거나 아카이브에 수록되지 않은 항목입니다.</p>
        <a class="empty-back" href="#/">← 목록으로</a>
      </div>`;
  }

  /* ---------------- routing ---------------- */
  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, query] = raw.split('?');
    const params = new URLSearchParams(query || '');
    if (!path || path === '') return { view: 'home' };
    if (path === 'characters') return { view: 'characters' };
    if (path === 'guide') return { view: 'guide' };
    let m = path.match(/^work\/(w\d+)$/);
    if (m) return { view: 'work', id: m[1] };
    m = path.match(/^character\/(c\d+(?:-tw)?)$/);
    if (m) return { view: 'character', id: m[1], from: params.get('from') || '' };
    return { view: 'notfound' };
  }

  function setNavActive(route) {
    let target;
    if (route.view === 'character') target = (route.from || '').startsWith('characters') ? 'characters' : 'works';
    else target = { home: 'works', work: 'works', characters: 'characters', guide: 'guide' }[route.view];
    document.querySelectorAll('.site-nav a').forEach((a) => {
      const on = a.dataset.nav === target;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function setTitle(title) {
    document.title = title ? `${title} · 공공 ARCHIVE` : '공공 ARCHIVE';
  }

  function render(preserveScroll) {
    const route = parseRoute();
    const prev = state.route;
    state.route = route;
    const isSameView = prev && prev.view === route.view && prev.id === route.id;
    if (route.view === 'work' && (!prev || prev.view !== 'work' || prev.id !== route.id)) state.workLang = 'kr';

    let html = '';
    if (route.view === 'home') { html = renderHome(); setTitle(''); }
    else if (route.view === 'work') {
      const w = worksById.get(route.id);
      html = renderWork(route.id); setTitle(w ? w.display : '찾을 수 없음');
    } else if (route.view === 'character') {
      const c = charsById.get(route.id);
      html = renderCharacter(route.id, route.from); setTitle(c ? c.name : '찾을 수 없음');
    } else if (route.view === 'characters') { html = renderCharactersIndex(); setTitle('CHARACTERS'); }
    else if (route.view === 'guide') { html = renderGuide(); setTitle('GUIDE'); }
    else { html = renderNotFound(); setTitle('찾을 수 없음'); }

    app.innerHTML = html;
    setNavActive(route);

    if (route.view === 'home') fillHomeGrid();
    if (route.view === 'characters') fillCharIndex();

    if (!preserveScroll || !isSameView) {
      try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
    }
    // keep focus on main for screen readers without scrolling jump
    if (!preserveScroll) {
      app.focus({ preventScroll: true });
    }
  }

  /* ---------------- events ---------------- */
  app.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (btn) {
      state.filter = btn.dataset.filter;
      app.querySelectorAll('[data-filter]').forEach((b) => {
        const on = b.dataset.filter === state.filter;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      fillHomeGrid();
    }
    const langBtn = e.target.closest('[data-work-lang]');
    if (langBtn) {
      state.workLang = langBtn.dataset.workLang === 'zh' ? 'zh' : 'kr';
      app.querySelectorAll('[data-work-lang]').forEach((b) => {
        const on = b.dataset.workLang === state.workLang;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      app.querySelectorAll('[data-desc-panel]').forEach((p) => {
        p.hidden = p.dataset.descPanel !== state.workLang;
      });
      const poster = app.querySelector('.work-poster img[data-cover-tw]');
      if (poster) {
        const zh = state.workLang === 'zh';
        poster.setAttribute('src', zh ? poster.dataset.coverTw : poster.dataset.coverKr);
        poster.setAttribute('alt', (zh ? poster.dataset.titleTw : poster.dataset.titleKr) + ' 커버');
      }
    }
  });

  app.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'charSearch') {
      state.charQuery = e.target.value;
      fillCharIndex();
    }
  });

  app.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'charWork') {
      state.charWork = e.target.value;
      fillCharIndex();
    }
  });

  window.addEventListener('hashchange', () => render(false));

  // first load
  if (!location.hash) location.hash = '#/';
  render(false);
})();
