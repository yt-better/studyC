/* SIIU · C++ 算法一本通 — shared page behaviour */
(function () {
    'use strict';

    var containers = new Set([
        'vector', 'stack', 'queue', 'deque', 'pair', 'tuple', 'array',
        'map', 'set', 'multimap', 'multiset', 'unordered_map', 'unordered_set',
        'priority_queue', 'bitset', 'string', 'list', 'forward_list'
    ]);

    var keywords = new Set([
        'alignas', 'alignof', 'and', 'and_eq', 'asm', 'auto', 'break', 'case',
        'catch', 'class', 'compl', 'concept', 'const', 'consteval', 'constexpr',
        'constinit', 'const_cast', 'continue', 'co_await', 'co_return', 'co_yield',
        'decltype', 'default', 'delete', 'do', 'dynamic_cast', 'else', 'enum',
        'explicit', 'export', 'extern', 'false', 'for', 'friend', 'goto', 'if',
        'inline', 'mutable', 'namespace', 'new', 'noexcept', 'not', 'not_eq',
        'nullptr', 'operator', 'or', 'or_eq', 'private', 'protected', 'public',
        'register', 'reinterpret_cast', 'requires', 'return', 'sizeof', 'static',
        'static_assert', 'static_cast', 'struct', 'switch', 'template', 'this',
        'thread_local', 'throw', 'true', 'try', 'typedef', 'typeid', 'typename',
        'union', 'using', 'virtual', 'volatile', 'while', 'xor', 'xor_eq'
    ]);

    var types = new Set([
        'bool', 'char', 'char8_t', 'char16_t', 'char32_t', 'double', 'float',
        'int', 'long', 'short', 'signed', 'unsigned', 'void', 'wchar_t', 'size_t',
        'string', 'int64_t', 'uint64_t'
    ]);

    function escapeHtml(value) {
        return value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function scanQuoted(source, start) {
        var quote = source[start];
        var i = start + 1;
        while (i < source.length) {
            if (source[i] === '\\') {
                i += 2;
                continue;
            }
            if (source[i] === quote) {
                i++;
                break;
            }
            if (source[i] === '\n') {
                break;
            }
            i++;
        }
        return i;
    }

    function highlight(code) {
        var out = '';
        var i = 0;
        var length = code.length;

        while (i < length) {
            var c = code[i];

            if (c === '/' && code[i + 1] === '/') {
                var lineEnd = code.indexOf('\n', i);
                if (lineEnd < 0) lineEnd = length;
                out += '<span class="tok-com">' + escapeHtml(code.slice(i, lineEnd)) + '</span>';
                i = lineEnd;
                continue;
            }

            if (c === '/' && code[i + 1] === '*') {
                var blockEnd = code.indexOf('*/', i + 2);
                blockEnd = blockEnd < 0 ? length : blockEnd + 2;
                out += '<span class="tok-com">' + escapeHtml(code.slice(i, blockEnd)) + '</span>';
                i = blockEnd;
                continue;
            }

            if (c === '"' || c === "'") {
                var quotedEnd = scanQuoted(code, i);
                out += '<span class="tok-str">' + escapeHtml(code.slice(i, quotedEnd)) + '</span>';
                i = quotedEnd;
                continue;
            }

            if (c === '#') {
                var directiveEnd = code.indexOf('\n', i);
                if (directiveEnd < 0) directiveEnd = length;
                out += '<span class="tok-pre">' + escapeHtml(code.slice(i, directiveEnd)) + '</span>';
                i = directiveEnd;
                continue;
            }

            if (/[A-Za-z_]/.test(c)) {
                var wordEnd = i + 1;
                while (wordEnd < length && /[A-Za-z0-9_]/.test(code[wordEnd])) wordEnd++;
                var word = code.slice(i, wordEnd);
                var after = wordEnd;
                while (after < length && /\s/.test(code[after])) after++;
                var className = '';
                if (containers.has(word)) {
                    className = 'tok-container';
                } else if (keywords.has(word)) {
                    className = 'tok-kw';
                } else if (types.has(word)) {
                    className = 'tok-type';
                } else if (code[after] === '(') {
                    className = 'tok-fn';
                }
                out += className
                    ? '<span class="' + className + '">' + escapeHtml(word) + '</span>'
                    : escapeHtml(word);
                i = wordEnd;
                continue;
            }

            if (/[0-9]/.test(c)) {
                var numberMatch = code.slice(i).match(/^(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)[uUlLfF]*/);
                var number = numberMatch ? numberMatch[0] : c;
                out += '<span class="tok-num">' + escapeHtml(number) + '</span>';
                i += number.length;
                continue;
            }

            out += escapeHtml(c);
            i++;
        }

        return out;
    }

    function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }
        return new Promise(function (resolve, reject) {
            var area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            try {
                document.execCommand('copy');
                resolve();
            } catch (error) {
                reject(error);
            } finally {
                area.remove();
            }
        });
    }

    function highlightAll() {
        document.querySelectorAll('.code-block code').forEach(function (node) {
            if (node.dataset.highlighted === '1') return;
            node.innerHTML = highlight(node.textContent);
            node.dataset.highlighted = '1';
        });
    }

    function setupCopyButtons() {
        document.addEventListener('click', function (event) {
            var button = event.target.closest('[data-copy]');
            if (!button) return;
            var wrapper = button.closest('.code-block');
            var code = wrapper ? wrapper.querySelector('code') : null;
            if (!code) return;
            var original = button.textContent;
            copyText(code.textContent).then(function () {
                button.textContent = '已复制';
                window.setTimeout(function () { button.textContent = original; }, 1300);
            }).catch(function () {
                button.textContent = '复制失败';
                window.setTimeout(function () { button.textContent = original; }, 1300);
            });
        });
    }

    function setupExampleFilter() {
        var input = document.querySelector('[data-example-filter]');
        if (!input) return;

        var cards = Array.prototype.slice.call(document.querySelectorAll('[data-example]'));
        var count = document.querySelector('[data-filter-count]');
        var empty = document.querySelector('[data-filter-empty]');

        function apply() {
            var query = input.value.trim().toLowerCase();
            var visible = 0;

            cards.forEach(function (card) {
                var matches = !query || card.textContent.toLowerCase().indexOf(query) !== -1;
                card.classList.toggle('is-hidden', !matches);
                if (matches) visible++;
            });

            if (count) count.textContent = visible + ' / ' + cards.length;
            if (empty) empty.classList.toggle('is-visible', visible === 0);
        }

        input.addEventListener('input', apply);
        apply();
    }

    function setupMobileSidebar() {
        if (!window.matchMedia('(max-width: 860px)').matches) return;
        if (localStorage.getItem('sidebarCollapsed') === '0') return;
        if (localStorage.getItem('sidebarCollapsed') === '1') return;
        document.body.classList.add('sidebar-collapsed');
    }

    function scrollActiveNavIntoView() {
        var nav = document.querySelector('.sidebar-nav');
        var active = nav && nav.querySelector('li.active');
        if (!nav || !active) return;
        var navRect = nav.getBoundingClientRect();
        var itemRect = active.getBoundingClientRect();
        if (itemRect.top < navRect.top || itemRect.bottom > navRect.bottom) {
            nav.scrollTop += itemRect.top - navRect.top - 80;
        }
    }

    function init() {
        highlightAll();
        setupCopyButtons();
        setupExampleFilter();
        setupMobileSidebar();
        scrollActiveNavIntoView();
    }

    window.cppHighlight = highlight;
    window.cppEscapeHtml = escapeHtml;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
