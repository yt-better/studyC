/* SIIU · C++ 算法一本通 — interactive STL case player */
(function () {
    'use strict';

    var root = document.getElementById('lab');
    if (!root) return;

    var labTabs = document.getElementById('labTabs');
    var labCaseTitle = document.getElementById('labCaseTitle');
    var labAction = document.getElementById('labAction');
    var labCounter = document.getElementById('labCounter');
    var labCode = document.getElementById('labCode');
    var labVisual = document.getElementById('labVisual');
    var labResult = document.getElementById('labResult');
    var labTip = document.getElementById('labTip');
    var labInput = document.getElementById('labInput');
    var labForm = document.getElementById('labForm');
    var labHint = document.getElementById('labHint');
    var labPresets = document.getElementById('labPresets');
    var labError = document.getElementById('labError');
    var labPrev = document.getElementById('labPrev');
    var labPlay = document.getElementById('labPlay');
    var labNext = document.getElementById('labNext');
    var labReset = document.getElementById('labReset');
    var labSpeed = document.getElementById('labSpeed');
    var labProgress = document.getElementById('labProgress');
    var labTimeline = document.getElementById('labTimeline');

    var esc = window.cppEscapeHtml || function (value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    };
    var highlight = window.cppHighlight || esc;

    var state = {
        key: 'vector',
        data: null,
        steps: [],
        index: 0,
        timer: null,
        playing: false,
        speed: 1,
        code: '',
        definition: null
    };

    var BRACKET_MATCH = { ')': '(', ']': '[', '}': '{' };

    function pad2(number) {
        return number < 10 ? '0' + number : String(number);
    }

    function parseVector(raw) {
        var parts = raw.trim().split(/[\s,，]+/).filter(Boolean);
        if (!parts.length) return { error: '请输入至少一个整数。' };
        if (parts.length > 12) return { error: '最多输入 12 个整数，避免图太长。' };

        var nums = [];
        for (var i = 0; i < parts.length; i++) {
            if (!/^-?\d{1,6}$/.test(parts[i])) {
                return { error: '第 ' + (i + 1) + ' 项不是整数（支持 -999999 ~ 999999）。' };
            }
            var n = parseInt(parts[i], 10);
            if (n < -999999 || n > 999999) {
                return { error: '第 ' + (i + 1) + ' 项超出范围（-999999 ~ 999999）。' };
            }
            nums.push(n);
        }
        return { data: { nums: nums }, value: nums.join(', ') };
    }

    function buildVector(data) {
        var nums = data.nums.slice();
        var code = [
            'vector<int> v;',
            'for (int x : {' + nums.join(', ') + '})',
            '    v.push_back(x);',
            '',
            'sort(v.begin(), v.end());',
            'v.erase(unique(v.begin(), v.end()), v.end());',
            '',
            'auto it = lower_bound(v.begin(), v.end(), 88);',
            "cout << (it - v.begin()) << '\\n';"
        ].join('\n');

        var steps = [];
        var items = [];
        var capacity = 0;

        steps.push({
            line: 0,
            short: '初始化',
            action: 'vector<int> v;  // 空容器，size = 0',
            visual: { kind: 'vector', items: [], capacity: 0 }
        });

        nums.forEach(function (x) {
            if (items.length + 1 > capacity) {
                capacity = capacity === 0 ? 1 : capacity * 2;
            }
            items.push(x);
            steps.push({
                line: 2,
                short: 'push ' + x,
                action: 'v.push_back(' + x + ')  // size = ' + items.length + ', capacity = ' + capacity,
                visual: { kind: 'vector', items: items.slice(), capacity: capacity, active: [items.length - 1] }
            });
        });

        var sorted = items.slice().sort(function (a, b) { return a - b; });
        steps.push({
            line: 4,
            short: 'sort',
            action: 'sort(v.begin(), v.end());  // 升序',
            visual: { kind: 'vector', items: sorted, capacity: capacity, sorted: true }
        });

        var unique = sorted.filter(function (value, i, list) {
            return i === 0 || value !== list[i - 1];
        });
        steps.push({
            line: 5,
            short: 'unique + erase',
            action: 'v.erase(unique(v.begin(), v.end()), v.end());  // 去重',
            visual: { kind: 'vector', items: unique, capacity: capacity, sorted: true }
        });

        var lower = 0;
        while (lower < unique.length && unique[lower] < 88) lower++;
        steps.push({
            line: 7,
            short: 'lower_bound',
            action: 'lower_bound(v.begin(), v.end(), 88)  → 下标 ' + lower,
            visual: { kind: 'vector', items: unique, capacity: capacity, sorted: true, cursor: lower }
        });

        var found = lower < unique.length && unique[lower] === 88;
        var result = found
            ? '输出：' + lower + '（v[' + lower + '] = 88）'
            : '输出：' + lower + '（88 不在 v 中，这是有序插入位置）';
        steps.push({
            line: 8,
            short: '输出',
            action: "cout << (it - v.begin()) << '\\n';",
            visual: { kind: 'vector', items: unique, capacity: capacity, sorted: true, cursor: lower },
            result: result
        });

        return { code: code, steps: steps, value: nums.join(', ') };
    }

    function parseStack(raw) {
        var source = raw.replace(/\s+/g, '');
        if (!source) return { error: '请输入括号串，例如 ([{}])。' };
        if (source.length > 24) return { error: '最多输入 24 个括号，避免图太长。' };
        if (/[^()[\]{}]/.test(source)) return { error: '只能输入圆括号、方括号和花括号。' };
        return { data: { source: source }, value: source };
    }

    function buildStack(data) {
        var source = data.source;
        var code = [
            'bool match(char a, char b) {',
            "    return (a == '(' && b == ')') ||",
            "           (a == '[' && b == ']') ||",
            "           (a == '{' && b == '}');",
            '}',
            '',
            'bool check(const string& s) {',
            '    stack<char> st;',
            '    for (char c : s) {',
            "        if (c == '(' || c == '[' || c == '{') {",
            '            st.push(c);',
            '        } else {',
            '            if (st.empty() || !match(st.top(), c))',
            '                return false;',
            '            st.pop();',
            '        }',
            '    }',
            '    return st.empty();',
            '}',
            '',
            'int main() {',
            '    string s = "' + source + '";',
            "    cout << (check(s) ? \"true\" : \"false\") << '\\n';",
            '}'
        ].join('\n');

        var steps = [];
        var stackItems = [];

        steps.push({
            line: 21,
            short: '初始化',
            action: 'string s = "' + source + '";  stack<char> st;',
            visual: { kind: 'stack', source: source, items: [], pos: -1, current: '' }
        });

        for (var i = 0; i < source.length; i++) {
            var c = source[i];
            if ('([{'.indexOf(c) !== -1) {
                stackItems.push(c);
                steps.push({
                    line: 10,
                    short: 'push ' + c,
                    action: "st.push('" + c + "')",
                    visual: {
                        kind: 'stack', source: source, items: stackItems.slice(),
                        pos: i, current: c
                    }
                });
                continue;
            }

            var top = stackItems[stackItems.length - 1];
            var matches = !!top && BRACKET_MATCH[c] === top;
            steps.push({
                line: 12,
                short: '检查 ' + c,
                action: '栈顶 ' + (top || '空') + ' 与 ' + c + ' 比较，' + (matches ? '匹配' : '不匹配'),
                visual: {
                    kind: 'stack', source: source, items: stackItems.slice(),
                    pos: i, current: c, checking: true, error: !matches
                }
            });

            if (!matches) {
                steps.push({
                    line: 13,
                    short: 'return false',
                    action: '括号不匹配：return false;',
                    visual: {
                        kind: 'stack', source: source, items: stackItems.slice(),
                        pos: i, current: c, failed: true, error: true
                    },
                    result: '结果：false（第 ' + (i + 1) + ' 个字符处失败）'
                });
                return { code: code, steps: steps, value: source };
            }

            stackItems.pop();
            steps.push({
                line: 14,
                short: 'pop ' + c,
                action: 'st.pop();  // 弹出一对匹配的括号',
                visual: {
                    kind: 'stack', source: source, items: stackItems.slice(),
                    pos: i, current: c, afterPop: true
                }
            });
        }

        var balanced = stackItems.length === 0;
        steps.push({
            line: 17,
            short: 'return ' + (balanced ? 'true' : 'false'),
            action: 'return st.empty();',
            visual: {
                kind: 'stack', source: source, items: stackItems.slice(),
                pos: -1, current: '', final: true, doneAll: true
            },
            result: '结果：' + (balanced ? 'true' : 'false') + (balanced ? '（括号完全匹配）' : '（还有未闭合的左括号）')
        });

        return { code: code, steps: steps, value: source };
    }

    function parsePair(raw) {
        var parts = raw.trim().split(/[,\n，;；]+/).map(function (part) {
            return part.trim();
        }).filter(Boolean);

        if (!parts.length) return { error: '请输入至少一项，例如 林:88, 周:92。' };
        if (parts.length > 8) return { error: '最多输入 8 项，避免图太长。' };

        var items = [];
        for (var i = 0; i < parts.length; i++) {
            var part = parts[i];
            var match = part.match(/^(\S{1,8})[:：]\s*(-?\d{1,3})$/u);
            if (!match) {
                match = part.match(/^(\S{1,8})\s+(-?\d{1,3})$/u);
            }
            if (!match) {
                return { error: '第 ' + (i + 1) + ' 项格式不对，请写成「姓名:分数」。' };
            }
            var score = parseInt(match[2], 10);
            if (score < -999 || score > 999) {
                return { error: '第 ' + (i + 1) + ' 项分数超出范围（-999 ~ 999）。' };
            }
            items.push({ name: match[1], score: score });
        }

        return {
            data: { items: items },
            value: items.map(function (item) { return item.name + ':' + item.score; }).join(', ')
        };
    }

    function buildPair(data) {
        var items = data.items;
        var lines = ['vector<pair<string,int>> v;'];
        items.forEach(function (item) {
            lines.push('v.emplace_back(' + JSON.stringify(item.name) + ', ' + item.score + ');');
        });
        var sortLine = lines.length;
        lines.push('sort(v.begin(), v.end(), [](const auto& a, const auto& b) {');
        lines.push('    if (a.second != b.second) return a.second > b.second;');
        lines.push('    return a.first < b.first;');
        lines.push('});');

        var code = lines.join('\n');
        var steps = [];
        var current = [];

        steps.push({
            line: 0,
            short: '初始化',
            action: 'vector<pair<string,int>> v;',
            visual: { kind: 'pair', items: [] }
        });

        items.forEach(function (item, i) {
            current.push(item);
            steps.push({
                line: 1 + i,
                short: item.name + ' ' + item.score,
                action: 'v.emplace_back("' + item.name + '", ' + item.score + ');',
                visual: { kind: 'pair', items: current.slice(), active: [current.length - 1] }
            });
        });

        var sorted = current.slice().sort(function (a, b) {
            if (a.score !== b.score) return b.score - a.score;
            return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
        });

        var top = sorted[0];
        steps.push({
            line: sortLine,
            short: 'sort',
            action: 'sort(...)  // 先按分数降序，再按姓名字典序升序',
            visual: { kind: 'pair', items: sorted, sorted: true },
            result: '排序完成，最高分：' + top.name + ' ' + top.score
        });

        return { code: code, steps: steps, value: items.map(function (item) { return item.name + ':' + item.score; }).join(', ') };
    }

    var CASES = {
        vector: {
            title: 'vector：排序、去重与有序查找',
            hint: '输入 1–12 个整数，用逗号或空格分隔；lower_bound 的查找目标固定为 88。',
            initial: '78, 92, 78, 65, 92, 88',
            tip: '观察 size 与 capacity：容量按 1、2、4、8 增长，erase 之后 capacity 不会缩回去。',
            presets: [
                { label: '去重查找', value: '78, 92, 78, 65, 92, 88' },
                { label: '负数也能排', value: '-3, 8, 8, 1, 5' }
            ],
            parse: parseVector,
            build: buildVector
        },
        stack: {
            title: 'stack：括号匹配',
            hint: '输入只包含 ()[]{} 的括号串，长度 1–24。',
            initial: '([{}])',
            tip: 'stack 只露出栈顶；匹配时看 top 和当前右括号是否成对。',
            presets: [
                { label: '合法样例', value: '([{}])' },
                { label: '交错失败', value: '([)]' }
            ],
            parse: parseStack,
            build: buildStack
        },
        pair: {
            title: 'pair：成绩排行榜',
            hint: '每项写成「姓名:分数」，用逗号分隔，最多 8 项。',
            initial: '林:88, 周:92, 陈:88, 许:95',
            tip: 'pair 默认先比 first 再比 second；排行榜要自定义 comparator：second 降序，first 升序。',
            presets: [
                { label: '成绩排序', value: '林:88, 周:92, 陈:88, 许:95' },
                { label: '同分看姓名', value: '甲:70, 乙:70, 丙:95, 丁:88' }
            ],
            parse: parsePair,
            build: buildPair
        }
    };

    function renderVector(visual) {
        var items = visual.items || [];
        var capacity = Math.max(visual.capacity || 0, items.length);
        var cells = '';

        for (var i = 0; i < capacity; i++) {
            var filled = i < items.length;
            var classes = ['lab-cell'];
            if (!filled) classes.push('is-empty');
            if (visual.active && visual.active.indexOf(i) !== -1) classes.push('is-active');
            if (visual.cursor === i) classes.push('is-cursor');
            cells += '<div class="' + classes.join(' ') + '">' +
                '<span class="lab-cell-value">' + (filled ? esc(String(items[i])) : '·') + '</span>' +
                '<span class="lab-cell-index">' + i + '</span>' +
                '</div>';
        }

        var cursor = visual.cursor !== undefined && visual.cursor !== null
            ? '<div class="lab-cursor-note">lower_bound(88) → 下标 ' + visual.cursor + '</div>'
            : '';
        var barWidth = capacity ? Math.min(100, Math.round(items.length / capacity * 100)) : 0;

        return '<div class="lab-viz-full">' +
            '<div class="lab-vector-head"><span>' + (visual.sorted ? '有序 / 已去重' : 'vector&lt;int&gt;') + '</span>' +
            '<span>size = ' + items.length + ' · capacity = ' + capacity + '</span></div>' +
            '<div class="lab-cells">' + (cells || '<div class="lab-placeholder">空 vector</div>') + '</div>' +
            cursor +
            '<div class="lab-capacity"><span>capacity</span>' +
            '<div class="lab-cap-bar"><div class="lab-cap-fill" style="width:' + barWidth + '%"></div></div>' +
            '<span>' + items.length + ' / ' + capacity + '</span></div>' +
            '</div>';
    }

    function renderStack(visual) {
        var items = visual.items || [];
        var source = visual.source || (state.data && state.data.source) || '';
        var bars = '';

        for (var i = items.length - 1; i >= 0; i--) {
            var classes = ['lab-stack-bar'];
            if (i === items.length - 1) classes.push('is-top');
            if (visual.error && i === items.length - 1) classes.push('is-bad');
            bars += '<div class="' + classes.join(' ') + '">' + esc(items[i]) + '</div>';
        }

        var chars = '';
        for (var j = 0; j < source.length; j++) {
            var charClass = 'lab-char';
            if (visual.doneAll) {
                charClass += ' is-done';
            } else if (j === visual.pos) {
                charClass += visual.error ? ' is-bad' : ' is-current';
            } else if (j < visual.pos) {
                charClass += ' is-done';
            }
            chars += '<span class="' + charClass + '">' + esc(source[j]) + '</span>';
        }

        return '<div class="lab-stack-wrap">' +
            '<div class="lab-stack-frame">' +
            '<div class="lab-stack-title">stack · top</div>' +
            '<div class="lab-stack">' + (bars || '<div class="lab-stack-empty">空</div>') + '</div>' +
            '</div>' +
            '<div class="lab-string-wrap">' +
            '<div class="lab-string-label">输入串</div>' +
            '<div class="lab-string">' + chars + '</div>' +
            '</div>' +
            '</div>';
    }

    function renderPair(visual) {
        var items = visual.items || [];
        if (!items.length) {
            return '<div class="lab-placeholder">空 vector&lt;pair&lt;string,int&gt;&gt;</div>';
        }

        var rows = items.map(function (item, i) {
            var classes = ['lab-pair-row'];
            if (visual.active && visual.active.indexOf(i) !== -1) classes.push('is-active');
            if (visual.sorted && i === 0) classes.push('is-active');
            return '<div class="' + classes.join(' ') + '">' +
                '<span class="lab-pair-rank">' + pad2(i + 1) + '</span>' +
                '<span class="lab-pair-name">' + esc(item.name) + '</span>' +
                '<span class="lab-pair-score">' + esc(String(item.score)) + '</span>' +
                '</div>';
        }).join('');

        return '<div class="lab-viz-full">' +
            '<div class="lab-pair-list">' + rows + '</div>' +
            '<div class="lab-cursor-note">pair 比较：先比 second（降序），再比 first（升序）</div>' +
            '</div>';
    }

    function renderVisual(visual) {
        if (!visual) return '<div class="lab-placeholder">等待运行案例</div>';
        if (visual.kind === 'vector') return renderVector(visual);
        if (visual.kind === 'stack') return renderStack(visual);
        if (visual.kind === 'pair') return renderPair(visual);
        return '';
    }

    function renderCode(code) {
        var lines = code.split('\n');
        labCode.innerHTML = lines.map(function (line, i) {
            return '<span class="lab-line" data-line="' + i + '">' + (highlight(line) || ' ') + '</span>';
        }).join('');
    }

    function renderTabs() {
        if (!labTabs) return;
        Array.prototype.forEach.call(labTabs.querySelectorAll('.lab-tab'), function (button) {
            var active = button.dataset.lab === state.key;
            button.setAttribute('aria-selected', active ? 'true' : 'false');
            button.classList.toggle('is-active', active);
        });
    }

    function renderPresets(definition) {
        if (!labPresets) return;
        labPresets.innerHTML = '<span class="cpp-label">预设</span>' +
            definition.presets.map(function (preset, i) {
                return '<button class="lab-preset" type="button" data-preset="' + i + '">' + esc(preset.label) + '</button>';
            }).join('');
    }

    function showError(message) {
        pausePlayback(false);
        state.steps = [];
        state.index = 0;
        state.code = '';
        labError.textContent = message;
        labError.classList.add('is-visible');
        labCode.innerHTML = '';
        labVisual.innerHTML = '<div class="lab-placeholder">修正输入后重新运行案例</div>';
        labVisual.classList.remove('is-error');
        labAction.textContent = '—';
        labCounter.textContent = '—';
        labResult.style.display = 'none';
        labProgress.style.width = '0';
        labTimeline.innerHTML = '';
        labPrev.disabled = true;
        labNext.disabled = true;
        labReset.disabled = true;
        labPlay.disabled = true;
    }

    function hideError() {
        labError.classList.remove('is-visible');
        labError.textContent = '';
    }

    function currentStep() {
        return state.steps[state.index];
    }

    function render() {
        hideError();
        if (!state.steps.length) return;

        var step = currentStep();
        var definition = state.definition;
        var total = state.steps.length;

        labCaseTitle.textContent = definition.title;
        labCounter.textContent = pad2(state.index + 1) + ' / ' + pad2(total);
        labAction.textContent = step.action;
        labTip.textContent = definition.tip;

        if (step.visual && step.visual.error) {
            labVisual.classList.add('is-error');
        } else {
            labVisual.classList.remove('is-error');
        }
        labVisual.innerHTML = renderVisual(step.visual);

        if (step.result) {
            labResult.style.display = '';
            labResult.textContent = step.result;
        } else {
            labResult.style.display = 'none';
            labResult.textContent = '';
        }

        if (total > 1) {
            labProgress.style.width = (state.index / (total - 1) * 100) + '%';
        } else {
            labProgress.style.width = '0';
        }

        Array.prototype.forEach.call(labCode.querySelectorAll('.lab-line'), function (line) {
            line.classList.toggle('is-current', Number(line.dataset.line) === step.line);
        });
        labCode.querySelectorAll('.lab-line.is-current').forEach(function (line) {
            var pre = labCode.parentElement;
            var preRect = pre.getBoundingClientRect();
            var lineRect = line.getBoundingClientRect();
            if (lineRect.top < preRect.top || lineRect.bottom > preRect.bottom) {
                pre.scrollTop += lineRect.top - preRect.top - pre.clientHeight / 2 + lineRect.height / 2;
            }
        });

        labTimeline.innerHTML = state.steps.map(function (item, i) {
            var classes = ['lab-step'];
            if (i === state.index) classes.push('is-active');
            else if (i < state.index) classes.push('is-done');
            return '<button type="button" class="' + classes.join(' ') + '" data-step="' + i + '">' +
                '<span class="lab-step-index">' + pad2(i + 1) + '</span>' + esc(item.short) + '</button>';
        }).join('');

        var activeStep = labTimeline.querySelector('.is-active');
        if (activeStep) {
            if (activeStep.offsetLeft < labTimeline.scrollLeft ||
                activeStep.offsetLeft + activeStep.offsetWidth > labTimeline.scrollLeft + labTimeline.clientWidth) {
                labTimeline.scrollLeft = Math.max(0, activeStep.offsetLeft - 24);
            }
        }

        labPrev.disabled = state.index === 0;
        labNext.disabled = state.index === total - 1;
        labReset.disabled = false;
        labPlay.disabled = false;

        if (state.playing) {
            labPlay.textContent = '⏸ 暂停';
        } else if (state.index === total - 1) {
            labPlay.textContent = '▶ 从头播放';
        } else {
            labPlay.textContent = '▶ 播放案例';
        }
    }

    function clearTicker() {
        if (state.timer !== null) {
            clearInterval(state.timer);
            state.timer = null;
        }
    }

    function pausePlayback(renderAfter) {
        clearTicker();
        state.playing = false;
        if (renderAfter) render();
    }

    function tick() {
        if (!state.steps.length) {
            pausePlayback(true);
            return;
        }
        if (state.index >= state.steps.length - 1) {
            pausePlayback(true);
            return;
        }
        state.index++;
        render();
        if (state.index >= state.steps.length - 1) {
            pausePlayback(true);
        }
    }

    function beginPlayback() {
        if (!state.steps.length) return;
        if (state.index >= state.steps.length - 1) state.index = 0;
        clearTicker();
        state.playing = true;
        state.timer = setInterval(tick, 900 / state.speed);
        render();
    }

    function loadCase(rawValue, autoplay) {
        pausePlayback(false);
        var definition = CASES[state.key];
        var parsed = definition.parse(rawValue);
        if (parsed.error) {
            showError(parsed.error);
            return;
        }

        var built = definition.build(parsed.data);
        state.definition = definition;
        state.data = parsed.data;
        state.steps = built.steps;
        state.index = 0;
        state.code = built.code;

        hideError();
        labInput.value = parsed.value;
        labCode.innerHTML = '';
        renderCode(built.code);
        render();
        if (autoplay) beginPlayback();
    }

    function selectCase(key, autoplay) {
        state.key = key;
        var definition = CASES[key];
        state.definition = definition;
        renderTabs();
        labInput.value = definition.initial;
        labHint.textContent = definition.hint;
        renderPresets(definition);
        labCaseTitle.textContent = definition.title;
        labTip.textContent = definition.tip;
        loadCase(definition.initial, autoplay);
    }

    function bindEvents() {
        if (labTabs) {
            labTabs.addEventListener('click', function (event) {
                var tab = event.target.closest('.lab-tab');
                if (!tab) return;
                selectCase(tab.dataset.lab, false);
            });
        }

        if (labForm) {
            labForm.addEventListener('submit', function (event) {
                event.preventDefault();
                loadCase(labInput.value, true);
            });
        }

        if (labPresets) {
            labPresets.addEventListener('click', function (event) {
                var button = event.target.closest('.lab-preset');
                if (!button) return;
                var definition = CASES[state.key];
                var preset = definition.presets[Number(button.dataset.preset)];
                if (!preset) return;
                labInput.value = preset.value;
                loadCase(preset.value, true);
            });
        }

        labPrev.addEventListener('click', function () {
            pausePlayback(false);
            if (state.index > 0) state.index--;
            render();
        });

        labNext.addEventListener('click', function () {
            pausePlayback(false);
            if (state.index < state.steps.length - 1) state.index++;
            render();
        });

        labReset.addEventListener('click', function () {
            pausePlayback(false);
            state.index = 0;
            render();
        });

        labPlay.addEventListener('click', function () {
            if (state.playing) {
                pausePlayback(true);
            } else {
                beginPlayback();
            }
        });

        labSpeed.addEventListener('change', function () {
            state.speed = parseFloat(labSpeed.value) || 1;
            if (state.playing) {
                clearTicker();
                state.timer = setInterval(tick, 900 / state.speed);
            }
        });

        labTimeline.addEventListener('click', function (event) {
            var button = event.target.closest('.lab-step');
            if (!button) return;
            pausePlayback(false);
            state.index = Number(button.dataset.step);
            render();
        });

        document.addEventListener('keydown', function (event) {
            if (event.target.matches('input, textarea, select, button')) return;
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                pausePlayback(false);
                if (state.index > 0) state.index--;
                render();
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                pausePlayback(false);
                if (state.index < state.steps.length - 1) state.index++;
                render();
            }
        });
    }

    bindEvents();
    selectCase('vector', false);

    var autoplay = new URLSearchParams(window.location.search).get('autoplay') === '1';
    if (autoplay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.setTimeout(beginPlayback, 350);
    }
})();
