/* ==========================================================================
   解宇航 · 作品集 — 数据驱动渲染
   首页：从 data/projects.json 渲染项目卡片网格 + 关于我模块
   详情页：按 body[data-slug] 从 data/projects.json 渲染该项目全部内容
   所有路径均为相对路径，保证在 GitHub Pages 子路径下可正常工作。
   ========================================================================== */
(function () {
  'use strict';

  /* 详情页位于 projects/{slug}/ 下，数据文件相对路径为 ../../data/projects.json；
     首页位于站点根，数据文件为 ./data/projects.json */
  var DATA_PATH = document.querySelector('#project-content')
    ? '../../data/projects.json'
    : './data/projects.json';

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getJSON() {
    return fetch(DATA_PATH, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      return res.json();
    });
  }

  function showError(boxId, err) {
    var box = document.getElementById(boxId);
    if (!box) { return; }
    box.innerHTML =
      '<div class="load-error">内容加载失败：' +
      esc(err && err.message ? err.message : err) +
      '。本站为数据驱动渲染，请通过本地静态服务器（如 python -m http.server）或 GitHub Pages 访问。</div>';
  }

  /* ---------- 首页渲染 ---------- */
  function renderHome(data) {
    var meta = data.meta || {};
    var projects = data.projects || [];

    var grid = document.getElementById('cards-container');
    if (grid) { grid.innerHTML = projects.map(cardHTML).join(''); }

    var about = meta.about;
    var box = document.getElementById('about-container');
    if (box && about) {
      box.innerHTML =
        '<div class="about-card">' +
          '<div class="about-grid">' +
            aboutItem('姓名', about.name) +
            aboutItem('学校', about.school) +
            aboutItem('学院', about.college) +
            aboutItem('学号', about.studentId) +
          '</div>' +
          '<p class="about-summary">' + esc(about.summary) + '</p>' +
        '</div>';
    }
  }

  function aboutItem(label, value) {
    return '<div class="about-item"><span class="label">' + esc(label) + '</span>' +
      '<span class="value">' + esc(value) + '</span></div>';
  }

  function cardHTML(p) {
    var tags = (p.tags || []).slice(0, 5)
      .map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; })
      .join('');
    var isImg = /\.(png|jpe?g|webp|gif|svg)$/i.test(p.cover || '');
    var coverHtml = isImg
      ? '<div class="card-cover">' +
          '<img src="./' + esc(p.cover) + '" alt="' + esc(p.title) + '" loading="lazy">' +
          '<span class="card-category-on-cover">' + esc(p.category) + '</span>' +
        '</div>'
      : '<div class="card-cover" style="background:linear-gradient(135deg,' +
          esc(p.cover) + ' 0%, #0f172a 100%)">' +
          '<span class="card-category-on-cover">' + esc(p.category) + '</span>' +
        '</div>';
    return (
      '<a class="card" href="./projects/' + encodeURIComponent(p.slug) + '/index.html"' +
        ' aria-label="查看项目：' + esc(p.title) + '">' +
        coverHtml +
        '<div class="card-body">' +
          '<h3 class="card-title">' + esc(p.title) + '</h3>' +
          '<p class="card-subtitle">' + esc(p.subtitle) + '</p>' +
          '<div class="card-meta">' +
            '<span class="badge badge-status">' + esc(p.status) + '</span>' +
            '<span>' + esc(p.year) + '</span>' +
          '</div>' +
          '<div class="card-tags">' + tags + '</div>' +
          '<span class="card-link">查看详情 →</span>' +
        '</div>' +
      '</a>'
    );
  }

  /* ---------- 详情页渲染 ---------- */
  function renderDetail(data) {
    var slug = document.body.getAttribute('data-slug') || '';
    var project = null;
    for (var i = 0; i < (data.projects || []).length; i += 1) {
      if (data.projects[i].slug === slug) { project = data.projects[i]; break; }
    }
    var meta = data.meta || {};
    var box = document.getElementById('project-content');
    if (!box) { return; }

    if (!project) {
      box.innerHTML = '<div class="load-error">未找到项目（slug: ' + esc(slug) + '）。</div>';
      return;
    }

    /* <title> = 项目名 - 解宇航的作品集 */
    document.title = project.title + ' - ' + (meta.siteTitle || '解宇航的作品集');

    var last = document.getElementById('breadcrumb-last');
    if (last) { last.textContent = project.title; }

    box.innerHTML = projectHTML(project);
  }

  function infoRow(k, v) {
    return '<li><span class="k">' + esc(k) + '：</span>' + esc(v) + '</li>';
  }

  function projectHTML(p) {
    /* 简介：按空行拆分成段落 */
    var description = (p.description || '').split(/\n{2,}/).map(function (para) {
      return '<p>' + esc(para.trim()) + '</p>';
    }).join('');

    /* 技术栈 */
    var tech = (p.techStack || []).map(function (t) {
      return '<li>' + esc(t) + '</li>';
    }).join('');

    /* 成果要点 */
    var highlights = (p.highlights || []).map(function (h) {
      return '<li>' + esc(h) + '</li>';
    }).join('');

    /* 封面图（若 cover 为图片则显示横幅图，否则无） */
    var isImg = /\.(png|jpe?g|webp|gif|svg)$/i.test(p.cover || '');
    var coverHTML = isImg
      ? '<div class="project-cover"><img src="../../' + esc(p.cover) + '" alt="' + esc(p.title) + '"></div>'
      : '';

    /* 交付文件（折叠区），支持 {name,url} 链接项与纯文本项 */
    var deliverables = (p.fileDeliverables || []).map(function (d) {
      if (d && typeof d === 'object' && d.url) {
        return '<li><a href="../../' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.name || '材料文件') + '（下载）</a></li>';
      }
      return '<li>' + esc(d) + '</li>';
    }).join('');
    var deliverablesHTML = deliverables
      ? '<section class="deliverables"><h2 class="section-title">交付文件</h2>' +
        '<details><summary>查看交付文件清单（' + (p.fileDeliverables || []).length + ' 项）</summary>' +
        '<ul class="deliverables-list">' + deliverables + '</ul></details></section>'
      : '';

    /* 链接：仅显示非 null 项，避免死链 */
    var links = p.links || {};
    var linkItems = [];
    if (links.demo) { linkItems.push(['在线演示', links.demo]); }
    if (links.github) { linkItems.push(['GitHub 仓库', links.github]); }
    if (links.report) { linkItems.push(['报告文档', links.report]); }
    var linksHTML = '';
    if (linkItems.length) {
      linksHTML = '<section class="deliverables"><h2 class="section-title">相关链接</h2>' +
        '<ul class="link-list">' +
        linkItems.map(function (it) {
          return '<li><a href="' + esc(it[1]) + '" target="_blank" rel="noopener">' + esc(it[0]) + '</a></li>';
        }).join('') +
        '</ul></section>';
    }

    /* 项目信息卡 */
    var infoItems = '';
    infoItems += infoRow('我的角色', p.role || '');
    if (p.team && p.team.length) { infoItems += infoRow('团队成员', p.team.join('、')); }
    if (p.advisor) { infoItems += infoRow('指导教师', p.advisor); }

    return (
      '<article class="project-detail">' +
        coverHTML +
        '<h1 class="project-title">' + esc(p.title) + '</h1>' +
        '<p class="project-subtitle">' + esc(p.subtitle) + '</p>' +
        '<div class="meta-row">' +
          '<span class="badge">' + esc(p.category) + '</span>' +
          '<span class="badge badge-year">' + esc(p.year) + '</span>' +
          '<span class="badge badge-status">' + esc(p.status) + '</span>' +
        '</div>' +
        '<div class="prose">' + description + '</div>' +
        '<div class="detail-grid">' +
          '<section class="info-card" aria-labelledby="info-heading">' +
            '<h3 id="info-heading">项目信息</h3><ul class="info-list">' + infoItems + '</ul>' +
          '</section>' +
          '<section class="info-card" aria-labelledby="stack-heading">' +
            '<h3 id="stack-heading">技术栈</h3><ul class="info-list">' + tech + '</ul>' +
          '</section>' +
        '</div>' +
        '<section class="deliverables"><h2 class="section-title">成果要点</h2>' +
          '<ul class="check-list">' + highlights + '</ul>' +
        '</section>' +
        deliverablesHTML +
        linksHTML +
        '<div class="return-row"><a class="btn" href="../../index.html">← 返回首页</a></div>' +
      '</article>'
    );
  }

  /* ---------- 启动 ---------- */
  function init() {
    var isDetail = document.querySelector('#project-content') !== null;
    var boxId = isDetail ? 'project-content' : 'cards-container';
    getJSON().then(function (data) {
      if (data && data.projects) {
        if (isDetail) { renderDetail(data); }
        else { renderHome(data); }
      } else {
        showError(boxId, '数据文件结构无效');
      }
    }).catch(function (err) {
      showError(boxId, err);
    });
  }

  init();
})();
