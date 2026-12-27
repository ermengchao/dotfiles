/*
 * Apple TV home hero for Jellyfin
 * ---------------------------------------------------------------------------
 * Adds a tvOS-style full-bleed "featured" carousel to the top of the Home tab:
 * artwork, title logo, metadata, overview, a Play/Resume capsule and More Info.
 *
 * Featured items: Continue Watching → Next Up → Recently Added (movies & shows).
 *
 * Install with the "JavaScript Injector" server plugin (paste this whole file).
 * Pairs with appletv.css but is self-contained (ships its own styles).
 * Works with both the classic and the React ("experimental") web layouts.
 */
(function () {
    'use strict';
    if (window.__atvHero) return;
    window.__atvHero = true;

    var CONFIG = {
        maxSlides: 10,
        resumeLimit: 5,
        nextUpLimit: 5,
        latestLimit: 12,
        interval: 9000,       // ms per slide
        refreshAfter: 60000   // re-fetch when returning to Home after this long
    };

    var STYLE = `
.atv-hero {
    position: relative;
    height: 82vh;
    min-height: 420px;
    max-height: 1100px;
    overflow: hidden;
    color: #fff;
    font-family: inherit;
    isolation: isolate;
    outline: none;
    contain: layout paint;
}
.atv-hero.atv-empty { display: none; }
.atv-hero-art {
    position: absolute;
    inset: 0;
    background-size: cover;
    background-position: center 20%;
    opacity: 0;
    transform: scale(1.06);
    transition: opacity 1.1s cubic-bezier(.2,.8,.2,1), transform 9.5s linear;
    z-index: -2;
}
.atv-hero-art.is-on { opacity: 1; transform: scale(1); }
.atv-hero.is-offscreen .atv-hero-art { transition: none; }
.atv-hero::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background:
        linear-gradient(90deg, rgba(0,0,0,.78) 0%, rgba(0,0,0,.42) 34%, rgba(0,0,0,0) 62%),
        linear-gradient(0deg, #000 0%, rgba(0,0,0,.72) 18%, rgba(0,0,0,.12) 46%, rgba(0,0,0,0) 70%),
        linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 22%);
}
.atv-hero-body {
    position: absolute;
    left: 4.5vw;
    right: 4.5vw;
    bottom: calc(6vh + 7.5em);
    max-width: 44em;
    transition: opacity .5s ease, transform .6s cubic-bezier(.2,.8,.2,1);
}
.atv-hero.is-switching .atv-hero-body { opacity: 0; transform: translateY(.6em); }
.atv-hero-kicker {
    font-size: .82em;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: rgba(235,235,245,.75);
    margin-bottom: .9em;
}
.atv-hero-logo {
    display: block;
    width: min(34vw, 560px);
    height: 18vh;
    max-height: 190px;
    background: no-repeat left bottom / contain;
    filter: drop-shadow(0 6px 24px rgba(0,0,0,.5));
    margin-bottom: 1em;
}
.atv-hero-title {
    font-size: clamp(2em, 4.2vw, 3.6em);
    font-weight: 800;
    letter-spacing: -.03em;
    line-height: 1.02;
    margin: 0 0 .35em;
    text-shadow: 0 2px 24px rgba(0,0,0,.5);
}
.atv-hero-sub {
    font-size: 1.15em;
    font-weight: 700;
    letter-spacing: -.01em;
    margin-bottom: .45em;
}
.atv-hero-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .35em .75em;
    font-size: .95em;
    font-weight: 500;
    color: rgba(235,235,245,.78);
    margin-bottom: .8em;
}
.atv-hero-badge {
    border: 1.5px solid rgba(235,235,245,.55);
    border-radius: 5px;
    padding: 0 .4em;
    font-size: .8em;
    font-weight: 700;
    line-height: 1.45;
}
.atv-hero-overview {
    font-size: 1.02em;
    line-height: 1.45;
    color: rgba(235,235,245,.82);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin: 0 0 1.3em;
    max-width: 38em;
    text-shadow: 0 1px 12px rgba(0,0,0,.4);
}
.atv-hero-actions { display: flex; align-items: center; gap: .75em; }
.atv-hero-btn {
    -webkit-appearance: none;
    appearance: none;
    border: 0;
    font: inherit;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: .45em;
    height: 3.1em;
    border-radius: 999px;
    transition: transform .3s cubic-bezier(.34,1.36,.5,1), background-color .2s ease, color .2s ease, box-shadow .3s ease;
}
.atv-hero-btn .material-icons { font-size: 1.5em; }
.atv-hero-play {
    padding: 0 1.6em 0 1.25em;
    min-width: 9.5em;
    background: rgba(255,255,255,.94);
    color: #000;
    font-weight: 700;
    font-size: 1.02em;
}
.atv-hero-play small {
    font-size: .82em;
    font-weight: 600;
    color: rgba(0,0,0,.55);
}
.atv-hero-icon {
    width: 3.1em;
    padding: 0;
    color: #fff;
    background: rgba(72,72,78,.58);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.22), inset 0 0 0 1px rgba(255,255,255,.08), 0 10px 34px rgba(0,0,0,.38);
}
.atv-hero-btn:hover, .atv-hero-btn:focus-visible { transform: scale(1.07); outline: none; }
.atv-hero-play:hover, .atv-hero-play:focus-visible { background: #fff; box-shadow: 0 24px 44px -14px rgba(0,0,0,.75); }
.atv-hero-icon:hover, .atv-hero-icon:focus-visible { background: rgba(255,255,255,.96); color: #000; }
.atv-hero-progress {
    width: 3.2em;
    height: .28em;
    border-radius: 999px;
    background: rgba(0,0,0,.18);
    overflow: hidden;
}
.atv-hero-progress > i { display: block; height: 100%; background: #000; border-radius: inherit; }
.atv-hero-dots {
    position: absolute;
    right: 4.5vw;
    bottom: calc(6vh + 8.4em);
    display: flex;
    gap: .45em;
    padding: .5em .65em;
    border-radius: 999px;
    background: rgba(28,28,32,.5);
}
.atv-hero-dot {
    width: .5em;
    height: .5em;
    flex: none;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: rgba(255,255,255,.4);
    cursor: pointer;
    transition: margin .35s cubic-bezier(.2,.8,.2,1), transform .35s cubic-bezier(.2,.8,.2,1), background-color .3s ease;
}
.atv-hero-dot.is-on { transform: scaleX(3); margin: 0 .5em; background: #fff; }
.atv-hero-nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    opacity: 0;
    transition: opacity .25s ease, transform .3s cubic-bezier(.34,1.36,.5,1), background-color .2s, color .2s;
}
.atv-hero:hover .atv-hero-nav { opacity: 1; }
.atv-hero-nav:hover { transform: translateY(-50%) scale(1.08); }
.atv-hero-prev { left: 1.2vw; }
.atv-hero-next { right: 1.2vw; }
.atv-hero + .sections,
.atv-hero ~ .homeSectionsContainer {
    position: relative;
    z-index: 1;
    margin-top: calc(-6vh - 6em);
}
.layout-mobile .atv-hero { height: 62vh; }
.layout-mobile .atv-hero-logo { width: 62vw; height: 12vh; }
.layout-mobile .atv-hero-overview { -webkit-line-clamp: 2; }
.layout-mobile .atv-hero-dots { left: 50%; right: auto; transform: translateX(-50%); bottom: calc(6vh + 6.4em); }
.layout-mobile .atv-hero-nav { display: none; }
@media (prefers-reduced-motion: reduce) {
    .atv-hero-art { transition: opacity .4s ease; transform: none !important; }
    .atv-hero-body { transition: opacity .2s ease; }
}
`;

    /* ---------- helpers ---------- */

    function api() { return window.ApiClient; }

    function ready() {
        var a = api();
        try { return !!(a && a.getCurrentUserId && a.getCurrentUserId() && a.accessToken && a.accessToken()); }
        catch (e) { return false; }
    }

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function icon(name) {
        var i = el('span', 'material-icons', name);
        i.setAttribute('aria-hidden', 'true');
        return i;
    }

    function getJSON(path, params) {
        var a = api();
        return a.getJSON(a.getUrl(path, params));
    }

    function img(id, type, tag, maxWidth) {
        if (!id || !tag) return null;
        return api().getUrl('Items/' + id + '/Images/' + type + (type === 'Backdrop' ? '/0' : ''), {
            tag: tag, maxWidth: maxWidth, quality: 90
        });
    }

    // request artwork at the size it is shown (window width × pixel ratio), in 480px buckets
    function artWidth() {
        var px = (window.innerWidth || 1920) * (window.devicePixelRatio || 1);
        return Math.min(3840, Math.max(960, Math.ceil(px / 480) * 480));
    }

    function minutes(ticks) { return Math.round(ticks / 600000000); }

    function runtime(ticks) {
        if (!ticks) return '';
        var m = minutes(ticks), h = Math.floor(m / 60);
        return h ? h + 'h ' + (m % 60) + 'm' : m + 'm';
    }

    function translate(key, fallback) {
        try {
            var g = window.Globalize;
            if (g && g.translate) { var t = g.translate(key); if (t && t !== key) return t; }
        } catch (e) { /* ignore */ }
        return fallback;
    }

    /* ---------- data ---------- */

    var FIELDS = 'Overview,Genres,ProductionYear,OfficialRating,CommunityRating,ParentId';
    var IMAGES = 'Backdrop,Logo,Thumb,Primary';

    function toSlide(item, kind) {
        var isEp = item.Type === 'Episode';
        var artId, artTag, logoId, logoTag;

        if (item.BackdropImageTags && item.BackdropImageTags.length && !isEp) {
            artId = item.Id; artTag = item.BackdropImageTags[0];
        } else if (item.ParentBackdropImageTags && item.ParentBackdropImageTags.length) {
            artId = item.ParentBackdropItemId; artTag = item.ParentBackdropImageTags[0];
        } else if (item.BackdropImageTags && item.BackdropImageTags.length) {
            artId = item.Id; artTag = item.BackdropImageTags[0];
        }
        var w = artWidth();
        var art = img(artId, 'Backdrop', artTag, w);
        if (!art && item.ImageTags && item.ImageTags.Thumb) art = img(item.Id, 'Thumb', item.ImageTags.Thumb, w);
        if (!art) return null; // no artwork, no hero

        if (item.ImageTags && item.ImageTags.Logo) { logoId = item.Id; logoTag = item.ImageTags.Logo; }
        else if (item.ParentLogoImageTag) { logoId = item.ParentLogoItemId; logoTag = item.ParentLogoImageTag; }

        var ud = item.UserData || {};
        var pos = ud.PlaybackPositionTicks || 0;
        var resume = pos > 0 && item.RunTimeTicks;

        return {
            id: item.Id,
            key: item.SeriesId || item.Id,
            serverId: item.ServerId,
            kind: kind,
            type: item.Type,
            art: art,
            logo: img(logoId, 'Logo', logoTag, 800),
            title: isEp ? (item.SeriesName || item.Name) : item.Name,
            sub: isEp ? ('S' + (item.ParentIndexNumber || 1) + ', E' + (item.IndexNumber || 1) + ' · ' + item.Name) : '',
            year: item.ProductionYear,
            rating: item.OfficialRating,
            stars: item.CommunityRating,
            genres: (item.Genres || []).slice(0, 2),
            length: !isEp && item.Type !== 'Series' ? runtime(item.RunTimeTicks) : '',
            overview: item.Overview || '',
            resumeTicks: resume ? pos : 0,
            pct: resume ? Math.min(100, (pos / item.RunTimeTicks) * 100) : 0,
            left: resume ? Math.max(1, minutes(item.RunTimeTicks - pos)) : 0,
            playable: item.Type !== 'Series'
        };
    }

    function load() {
        var userId = api().getCurrentUserId();
        var common = { userId: userId, fields: FIELDS, enableImageTypes: IMAGES, imageTypeLimit: 1, enableUserData: true };

        var resume = getJSON('UserItems/Resume', Object.assign({
            limit: CONFIG.resumeLimit, mediaTypes: 'Video', includeItemTypes: 'Movie,Episode'
        }, common)).then(function (r) { return r.Items || []; }).catch(function () { return []; });

        var nextUp = getJSON('Shows/NextUp', Object.assign({
            limit: CONFIG.nextUpLimit, enableResumable: false, disableFirstEpisode: false
        }, common)).then(function (r) { return r.Items || []; }).catch(function () { return []; });

        var latest = getJSON('Items', Object.assign({
            includeItemTypes: 'Movie,Series', recursive: true, sortBy: 'DateLastContentAdded,DateCreated',
            sortOrder: 'Descending', limit: CONFIG.latestLimit, imageTypes: 'Backdrop', isPlayed: false
        }, common)).then(function (r) { return r.Items || []; }).catch(function () { return []; });

        return Promise.all([resume, nextUp, latest]).then(function (res) {
            var seen = {}, out = [];
            var kinds = [
                translate('HeaderContinueWatching', 'Continue Watching'),
                translate('NextUp', 'Up Next'),
                translate('HeaderLatestMedia', 'Recently Added')
            ];
            res.forEach(function (items, i) {
                items.forEach(function (it) {
                    var s = toSlide(it, kinds[i]);
                    if (s && !seen[s.key] && out.length < CONFIG.maxSlides) { seen[s.key] = 1; out.push(s); }
                });
            });
            return out;
        });
    }

    /* ---------- actions ---------- */

    function openDetails(s) {
        location.hash = '#/details?id=' + encodeURIComponent(s.id) + '&serverId=' + encodeURIComponent(s.serverId || api().serverId());
    }

    function play(s) {
        if (!s.playable) return openDetails(s);
        var a = api();
        // Ask the server to send "Play" to this very client; jellyfin-web's own
        // remote-control handler then starts playback (honours the resume point).
        a.getSessions({ deviceId: a.deviceId() }).then(function (sessions) {
            var me = sessions && sessions[0];
            if (!me) throw new Error('no session');
            return a.ajax({
                type: 'POST',
                url: a.getUrl('Sessions/' + me.Id + '/Playing', {
                    playCommand: 'PlayNow', itemIds: s.id, startPositionTicks: s.resumeTicks || 0
                })
            });
        }).catch(function () { openDetails(s); });
    }

    /* ---------- view ---------- */

    function Hero() {
        this.root = el('section', 'atv-hero atv-empty');
        this.root.setAttribute('aria-roledescription', 'carousel');
        this.root.tabIndex = -1;
        this.arts = [el('div', 'atv-hero-art'), el('div', 'atv-hero-art')];
        this.body = el('div', 'atv-hero-body');
        this.dots = el('div', 'atv-hero-dots');
        var prev = el('button', 'atv-hero-btn atv-hero-icon atv-hero-nav atv-hero-prev');
        var next = el('button', 'atv-hero-btn atv-hero-icon atv-hero-nav atv-hero-next');
        prev.type = next.type = 'button';
        prev.setAttribute('aria-label', 'Previous'); next.setAttribute('aria-label', 'Next');
        prev.appendChild(icon('chevron_left')); next.appendChild(icon('chevron_right'));
        this.arts.forEach(function (a) { this.root.appendChild(a); }, this);
        this.root.append(this.body, this.dots, prev, next);

        this.onScreen = true;
        var hero = this;
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                hero.onScreen = entries[entries.length - 1].isIntersecting;
                hero.root.classList.toggle('is-offscreen', !hero.onScreen);
            }, { threshold: 0.15 }).observe(this.root);
        }

        this.slides = [];
        this.index = 0;
        this.front = 0;
        this.timer = null;
        this.paused = false;
        this.loadedAt = 0;
        this.userId = null;

        var self = this;
        prev.addEventListener('click', function () { self.go(self.index - 1, true); });
        next.addEventListener('click', function () { self.go(self.index + 1, true); });
        this.root.addEventListener('mouseenter', function () { self.paused = true; });
        this.root.addEventListener('mouseleave', function () { self.paused = false; });
        this.root.addEventListener('focusin', function () { self.paused = true; });
        this.root.addEventListener('focusout', function () { self.paused = false; });
        this.root.addEventListener('keydown', function (e) {
            if (e.target.closest('.atv-hero-actions')) {
                // let the app's focus engine move between buttons; only wrap at the edges
                var btns = Array.prototype.slice.call(self.body.querySelectorAll('.atv-hero-btn'));
                var i = btns.indexOf(e.target);
                if (e.key === 'ArrowLeft' && i === 0) { self.go(self.index - 1, true); e.preventDefault(); e.stopPropagation(); }
                if (e.key === 'ArrowRight' && i === btns.length - 1) { self.go(self.index + 1, true); e.preventDefault(); e.stopPropagation(); }
            }
        });
    }

    Hero.prototype.refresh = function () {
        var self = this;
        this.loadedAt = Date.now();
        this.userId = api().getCurrentUserId();
        return load().then(function (slides) {
            self.slides = slides;
            self.root.classList.toggle('atv-empty', !slides.length);
            self.renderDots();
            if (slides.length) self.go(Math.min(self.index, slides.length - 1), false, true);
            self.place();
        }).catch(function (e) { console.warn('[atv-hero]', e); });
    };

    Hero.prototype.renderDots = function () {
        var self = this;
        this.dots.textContent = '';
        this.dots.style.display = this.slides.length > 1 ? '' : 'none';
        this.slides.forEach(function (s, i) {
            var d = el('button', 'atv-hero-dot');
            d.type = 'button';
            d.setAttribute('aria-label', s.title);
            d.addEventListener('click', function () { self.go(i, true); });
            self.dots.appendChild(d);
        });
        this.root.querySelectorAll('.atv-hero-nav').forEach(function (b) {
            b.style.display = self.slides.length > 1 ? '' : 'none';
        });
    };

    Hero.prototype.go = function (i, user, instant) {
        var n = this.slides.length;
        if (!n) return;
        i = ((i % n) + n) % n;
        var s = this.slides[i];
        var self = this;
        this.index = i;

        // preload, then crossfade
        var pic = new Image();
        pic.onload = pic.onerror = function () {
            if (self.slides[self.index] !== s) return;
            var back = self.arts[1 - self.front], front = self.arts[self.front];
            back.style.backgroundImage = 'url("' + s.art + '")';
            back.classList.remove('is-on');
            void back.offsetWidth; // restart the slow zoom
            back.classList.add('is-on');
            front.classList.remove('is-on');
            self.front = 1 - self.front;
        };
        pic.src = s.art;
        var nextSlide = this.slides[(i + 1) % n];
        if (n > 1 && nextSlide && !nextSlide.preloaded) { nextSlide.preloaded = true; new Image().src = nextSlide.art; }

        if (instant) {
            this.renderBody(s);
        } else {
            this.root.classList.add('is-switching');
            setTimeout(function () {
                if (self.slides[self.index] === s) self.renderBody(s);
                self.root.classList.remove('is-switching');
            }, 380);
        }
        Array.prototype.forEach.call(this.dots.children, function (d, j) { d.classList.toggle('is-on', j === i); });
        if (user) this.restart();
    };

    Hero.prototype.renderBody = function (s) {
        var b = this.body;
        b.textContent = '';
        b.appendChild(el('div', 'atv-hero-kicker', s.kind));

        if (s.logo) {
            var logo = el('div', 'atv-hero-logo');
            logo.setAttribute('role', 'img');
            logo.setAttribute('aria-label', s.title);
            logo.style.backgroundImage = 'url("' + s.logo + '")';
            b.appendChild(logo);
        } else {
            b.appendChild(el('h1', 'atv-hero-title', s.title));
        }
        if (s.sub) b.appendChild(el('div', 'atv-hero-sub', s.sub));

        var meta = el('div', 'atv-hero-meta');
        if (s.year) meta.appendChild(el('span', '', s.year));
        if (s.length) meta.appendChild(el('span', '', s.length));
        if (s.rating) meta.appendChild(el('span', 'atv-hero-badge', s.rating));
        if (s.stars) meta.appendChild(el('span', '', '★ ' + s.stars.toFixed(1)));
        if (s.genres.length) meta.appendChild(el('span', '', s.genres.join(', ')));
        if (meta.childNodes.length) b.appendChild(meta);

        if (s.overview) b.appendChild(el('p', 'atv-hero-overview', s.overview));

        var actions = el('div', 'atv-hero-actions');
        var playBtn = el('button', 'atv-hero-btn atv-hero-play');
        playBtn.type = 'button';
        playBtn.appendChild(icon('play_arrow'));
        if (!s.playable) {
            playBtn.appendChild(el('span', '', translate('ButtonMore', 'View')));
        } else if (s.resumeTicks) {
            playBtn.appendChild(el('span', '', translate('ButtonResume', 'Resume')));
            var prog = el('span', 'atv-hero-progress'), fill = el('i');
            fill.style.width = s.pct + '%';
            prog.appendChild(fill);
            playBtn.appendChild(prog);
            playBtn.appendChild(el('small', '', s.left + ' min'));
        } else {
            playBtn.appendChild(el('span', '', translate('Play', 'Play')));
        }
        playBtn.addEventListener('click', function () { play(s); });

        var info = el('button', 'atv-hero-btn atv-hero-icon');
        info.type = 'button';
        info.title = translate('ButtonInfo', 'More Info');
        info.setAttribute('aria-label', info.title);
        info.appendChild(icon('info_outline'));
        info.addEventListener('click', function () { openDetails(s); });

        actions.append(playBtn, info);
        b.appendChild(actions);
    };

    Hero.prototype.restart = function () {
        var self = this;
        clearInterval(this.timer);
        this.timer = setInterval(function () {
            if (!self.paused && self.onScreen && !document.hidden && self.isVisible() && self.slides.length > 1) self.go(self.index + 1);
        }, CONFIG.interval);
    };

    Hero.prototype.stop = function () { clearInterval(this.timer); this.timer = null; };

    Hero.prototype.isVisible = function () {
        return this.root.isConnected && this.root.offsetParent !== null;
    };

    // Pull the hero up under the (transparent) header to the very top of the
    // document and stretch it edge to edge, whatever padding the layout adds.
    Hero.prototype.place = function () {
        if (!this.isVisible()) return;
        var r = this.root;
        r.style.marginTop = r.style.marginLeft = '0px';
        r.style.width = '';
        var hr = r.getBoundingClientRect();
        r.style.marginTop = -(hr.top + window.scrollY) + 'px';
        r.style.marginLeft = -hr.left + 'px';
        r.style.width = document.documentElement.clientWidth + 'px';
    };

    /* ---------- lifecycle ---------- */

    var hero = null;

    function ensureStyle() {
        if (document.getElementById('atv-hero-style')) return;
        var st = el('style');
        st.id = 'atv-hero-style';
        st.textContent = STYLE;
        document.head.appendChild(st);
    }

    function homeTab() {
        return document.querySelector('#indexPage:not(.hide) #homeTab');
    }

    function sync() {
        if (!ready()) return;
        var tab = homeTab();
        if (!tab) { if (hero) hero.stop(); return; }

        ensureStyle();
        if (!hero) hero = new Hero();
        var moved = false;
        if (hero.root.parentNode !== tab || tab.firstElementChild !== hero.root) {
            tab.insertBefore(hero.root, tab.firstChild);
            moved = true;
        }
        var stale = Date.now() - hero.loadedAt > CONFIG.refreshAfter || hero.userId !== api().getCurrentUserId();
        if (stale) hero.refresh();
        if (!hero.timer) { hero.restart(); moved = true; } // just came back to Home
        if (moved) hero.place();
    }

    var queued = false;
    function schedule() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; sync(); });
    }

    // watch page switches (pages toggle the "hide" class) and DOM swaps,
    // ignoring the hero's own animation class changes
    function relevant(r) {
        var t = r.target;
        if (r.type === 'attributes') {
            // pages are shown/hidden by toggling "hide"; home tabs by "is-active"
            return t.classList && (t.id === 'indexPage' || t.classList.contains('page') ||
                t.classList.contains('mainAnimatedPage') || t.classList.contains('pageTabContent'));
        }
        if (t.closest && t.closest('.atv-hero')) return false;
        if (hero && r.removedNodes.length) {
            for (var j = 0; j < r.removedNodes.length; j++) if (r.removedNodes[j] === hero.root) return true;
        }
        for (var k = 0; k < r.addedNodes.length; k++) {
            var n = r.addedNodes[k];
            if (n.nodeType === 1 && (n.id === 'indexPage' || n.id === 'homeTab' || n.classList.contains('page') ||
                n.classList.contains('mainAnimatedPage') || n.querySelector('#homeTab'))) return true;
        }
        return false;
    }
    new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i++) if (relevant(records[i])) { schedule(); return; }
    }).observe(document.documentElement, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['class']
    });
    window.addEventListener('hashchange', schedule);
    window.addEventListener('resize', function () { if (hero) hero.place(); });
    document.addEventListener('viewshow', schedule, true);

    // ApiClient appears after the app boots / the user signs in
    var boot = setInterval(function () { if (ready()) { clearInterval(boot); schedule(); } }, 400);
})();

/*
 * Apple TV playback screen helpers (pairs with section 12 of appletv.css)
 * ---------------------------------------------------------------------------
 * - shows the episode name and show title above the transport pill
 * - picks the skip-button glyphs (5 / 10 / 30 s) from your Jellyfin
 *   Settings → Playback skip lengths
 * - adds a Playback Speed button that opens Jellyfin's speed menu directly
 * Everything else (layout, pill, centre buttons, volume) is pure CSS.
 */
(function () {
    'use strict';
    if (window.__atvPlayer) return;
    window.__atvPlayer = true;

    var root = document.documentElement;
    root.classList.add('atv-osd-js');

    function api() {
        var c = window.ApiClient;
        return c && c.getCurrentUserId && c.getCurrentUserId() ? c : null;
    }
    function osd() {
        // a second play adds another #videoOsdPage; the old one stays, hidden
        return document.querySelector('#videoOsdPage:not(.hide)');
    }

    // ── skip lengths → data attributes the CSS turns into replay_10 etc. ──
    var prefsAt = 0;
    function loadPrefs() {
        var c = api();
        if (!c || Date.now() - prefsAt < 30000) return;
        prefsAt = Date.now();
        c.getDisplayPreferences('usersettings', c.getCurrentUserId(), 'emby').then(function (p) {
            var cp = (p && p.CustomPrefs) || {};
            root.setAttribute('data-atv-skip-back', Math.round((parseInt(cp.skipBackLength, 10) || 10000) / 1000));
            root.setAttribute('data-atv-skip-fwd', Math.round((parseInt(cp.skipForwardLength, 10) || 30000) / 1000));
        }).catch(function () { prefsAt = 0; });
    }

    // ── titles above the pill: "S1, E2 · Episode" over the show title ──
    var lastKey = null, seq = 0;
    function titles(tries) {
        var page = osd(), c = api();
        if (!page || !c) return;
        var key = document.title;
        if (!tries && key === lastKey && page.querySelector('.atvOsdTitles')) return;
        lastKey = key;
        var my = ++seq;
        tries = tries || 0;
        c.getSessions({ deviceId: c.deviceId() }).then(function (s) {
            if (my !== seq) return;
            var item = s && s[0] && s[0].NowPlayingItem;
            // the session can lag behind a track change; wait for it to catch up
            if ((!item || key.indexOf(item.Name) === -1) && tries < 6) {
                setTimeout(function () { if (my === seq) titles(tries + 1); }, 700);
                return;
            }
            render(page, item, key);
        }).catch(function () {});
    }
    function render(page, it, fallback) {
        var host = page.querySelector('.osdMainTextContainer');
        if (!host) return;
        var box = host.querySelector('.atvOsdTitles');
        if (!box) {
            box = document.createElement('div');
            box.className = 'atvOsdTitles';
            box.innerHTML = '<div class="atvOsdEyebrow"></div><div class="atvOsdTitle"></div>';
            host.insertBefore(box, host.firstChild);
        }
        var eyebrow = '', title = fallback || '';
        if (it) {
            title = it.Name || title;
            if (it.Type === 'Episode') {
                // Apple TV: episode name on top, show title below
                title = it.SeriesName || title;
                eyebrow = it.Name || '';
            } else if (it.Type === 'TvChannel') {
                eyebrow = it.Name || '';
                title = (it.CurrentProgram && it.CurrentProgram.Name) || title;
            } else if (it.Artists && it.Artists.length) {
                eyebrow = it.Artists.join(', ');
            }
        }
        box.children[0].textContent = eyebrow;
        box.children[1].textContent = title;
    }

    // ── Playback Speed button (Jellyfin keeps speed inside the ⚙ menu) ──
    function speedButton(page) {
        if (page.querySelector('.btnAtvSpeed')) return;
        var gear = page.querySelector('.btnVideoOsdSettings');
        if (!gear) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'paper-icon-button-light autoSize btnAtvSpeed';
        b.title = 'Playback Speed';
        b.setAttribute('aria-label', 'Playback Speed');
        b.innerHTML = '<span class="xlargePaperIconButton material-icons speed" aria-hidden="true"></span>';
        b.addEventListener('click', function (e) {
            e.preventDefault();
            openSpeed(gear);
        });
        gear.parentNode.insertBefore(b, gear);
    }
    function openSpeed(gear) {
        // open ⚙, pick "Playback speed" while the first menu is invisible
        root.classList.add('atv-speed-pending');
        var picked = false, timer;
        // react to the menus as they are added, not on the next frame: during
        // playback a frame can take 40ms, which would use up the time budget
        var watch = new MutationObserver(function () {
            var row = document.querySelector('.actionSheet [data-id="playbackrate"]');
            if (!picked && row) { picked = true; row.click(); }
            else if (picked && !row && document.querySelector('.actionSheet')) finish();
        });
        function finish() {
            clearTimeout(timer);
            watch.disconnect();
            root.classList.remove('atv-speed-pending');
        }
        watch.observe(document.body, { childList: true });
        // not supported by this player, or the menu changed: show what opened
        timer = setTimeout(finish, 1500);
        gear.click();
    }

    function onShow() {
        var page = osd();
        if (!page) return;
        loadPrefs();
        speedButton(page);
        lastKey = null;
        titles();
    }
    document.addEventListener('viewshow', function () { setTimeout(onShow, 0); }, true);
    window.addEventListener('hashchange', function () { setTimeout(onShow, 60); });
    // the player sets document.title whenever the playing item changes
    new MutationObserver(function () { if (osd()) titles(); })
        .observe(document.head, { childList: true, subtree: true, characterData: true });
    var boot = setInterval(function () { if (api()) { clearInterval(boot); loadPrefs(); onShow(); } }, 500);
})();
