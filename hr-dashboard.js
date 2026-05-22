// Ensure hrData is loaded from data.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof hrData === 'undefined') {
        document.getElementById('bannerText').innerText = "Lỗi: Không tải được dữ liệu (hrData undefined).";
        return;
    }

    // State
    let currentData = [...hrData];
    let filters = { region: 'ALL', province: 'ALL', am: 'ALL', hub: 'ALL' };
    let currentSort = { column: null, asc: true, tableId: null };

    // DOM Elements
    const filterRegion = document.getElementById('filterRegion');
    const filterProvince = document.getElementById('filterProvince');
    const filterAM = document.getElementById('filterAM');
    const filterHubSelect = document.getElementById('filterHubSelect');
    const resetBtn = document.getElementById('resetFiltersBtn');
    
    // Initialize
    initFilters();
    bindEvents();
    updateDashboard();

    function initFilters() {
        const regions = [...new Set(hrData.map(d => d.vung).filter(Boolean))].sort();
        populateSelect(filterRegion, regions, 'Tất cả Vùng');
        
        updateProvinceOptions();
        updateAMOptions();
        updateHubOptions();
    }

    function updateProvinceOptions() {
        let filtered = hrData;
        if(filters.region !== 'ALL') filtered = filtered.filter(d => d.vung === filters.region);
        const provinces = [...new Set(filtered.map(d => d.tinh).filter(Boolean))].sort();
        populateSelect(filterProvince, provinces, 'Tất cả Tỉnh', filters.province);
    }

    function updateAMOptions() {
        let filtered = hrData;
        if(filters.region !== 'ALL') filtered = filtered.filter(d => d.vung === filters.region);
        if(filters.province !== 'ALL') filtered = filtered.filter(d => d.tinh === filters.province);
        const ams = [...new Set(filtered.map(d => d.am).filter(Boolean))].sort();
        populateSelect(filterAM, ams, 'Tất cả AM', filters.am);
    }

    function updateHubOptions() {
        let filtered = hrData;
        if(filters.region !== 'ALL') filtered = filtered.filter(d => d.vung === filters.region);
        if(filters.province !== 'ALL') filtered = filtered.filter(d => d.tinh === filters.province);
        if(filters.am !== 'ALL') filtered = filtered.filter(d => d.am === filters.am);
        const hubs = [...new Set(filtered.map(d => d.buu_cuc).filter(Boolean))].sort();
        populateSelect(filterHubSelect, hubs, 'Tất cả Bưu cục', filters.hub);
    }

    function populateSelect(selectEl, options, allText, currentVal = 'ALL') {
        selectEl.innerHTML = `<option value="ALL">${allText}</option>`;
        options.forEach(opt => {
            const selected = opt === currentVal ? 'selected' : '';
            selectEl.innerHTML += `<option value="${opt}" ${selected}>${opt}</option>`;
        });
        if(currentVal !== 'ALL' && !options.includes(currentVal)) {
            selectEl.value = 'ALL';
        }
    }

    function bindEvents() {
        // Filters
        filterRegion.addEventListener('change', (e) => {
            filters.region = e.target.value;
            filters.province = 'ALL';
            filters.am = 'ALL';
            filters.hub = 'ALL';
            updateProvinceOptions();
            updateAMOptions();
            updateHubOptions();
            applyFilters();
        });

        filterProvince.addEventListener('change', (e) => {
            filters.province = e.target.value;
            filters.am = 'ALL';
            filters.hub = 'ALL';
            updateAMOptions();
            updateHubOptions();
            applyFilters();
        });

        filterAM.addEventListener('change', (e) => {
            filters.am = e.target.value;
            filters.hub = 'ALL';
            updateHubOptions();
            applyFilters();
        });

        if (filterHubSelect) {
            filterHubSelect.addEventListener('change', (e) => {
                filters.hub = e.target.value;
                applyFilters();
            });
        }

        resetBtn.addEventListener('click', () => {
            filters = { region: 'ALL', province: 'ALL', am: 'ALL', hub: 'ALL' };
            filterRegion.value = 'ALL';
            updateProvinceOptions();
            updateAMOptions();
            updateHubOptions();
            applyFilters();
        });

        // Tabs — sidebar .menu-item buttons
        document.querySelectorAll('.menu-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.menu-item').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
                e.currentTarget.classList.add('active');
                const targetId = e.currentTarget.getAttribute('data-tab');
                if (targetId) document.getElementById(targetId).classList.add('active');
                // Update topbar title
                const label = e.currentTarget.querySelector('span');
                if (label) {
                    document.getElementById('currentPageTitle').innerText = label.innerText;
                }
            });
        });

        // Table Sorting
        document.querySelectorAll('th[data-sort]').forEach(th => {
            th.addEventListener('click', (e) => {
                const tableId = th.closest('table').id;
                const column = th.getAttribute('data-sort');
                
                if (currentSort.tableId === tableId && currentSort.column === column) {
                    currentSort.asc = !currentSort.asc;
                } else {
                    currentSort = { tableId, column, asc: false }; // Default descending for bad metrics
                }
                
                // Update UI arrows
                th.closest('tr').querySelectorAll('i.fa-sort, i.fa-sort-up, i.fa-sort-down').forEach(i => {
                    i.className = 'fa-solid fa-sort';
                });
                const icon = th.querySelector('i');
                if (icon) {
                    icon.className = currentSort.asc ? 'fa-solid fa-sort-up' : 'fa-solid fa-sort-down';
                }

                renderSpecificTable(tableId);
            });
        });

        // View Toggles (Hiring & Tenure)
        document.querySelectorAll('.view-toggles button').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const parent = e.currentTarget.closest('.card-head') || e.currentTarget.closest('.panel-header');
                parent.querySelectorAll('button').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                const viewType = e.currentTarget.getAttribute('data-view');
                const tabPane = e.currentTarget.closest('.tab-pane');
                if (tabPane && tabPane.id === 'tab-hiring') {
                    renderHiringTable(viewType);
                } else if (tabPane && tabPane.id === 'tab-tenure') {
                    renderTenureTable(viewType);
                }
            });
        });
    }

    function applyFilters() {
        currentData = hrData.filter(d => {
            let match = true;
            if (filters.region !== 'ALL' && d.vung !== filters.region) match = false;
            if (filters.province !== 'ALL' && d.tinh !== filters.province) match = false;
            if (filters.am !== 'ALL' && d.am !== filters.am) match = false;
            if (filters.hub !== 'ALL' && d.buu_cuc !== filters.hub) match = false;
            return match;
        });
        updateDashboard();
    }

    function updateDashboard() {
        renderWarningBanner();
        renderKPIs();
        renderSidebarKPIs();
        
        // Render Tables
        renderRegionLowlight();
        renderProvinceLowlight();
        renderAMLowlight();
        renderHubLowlight();
        
        renderHiringTable('hub');
        renderTenureTable('hub');
        renderCharts();
    }

    // --- Part 1 & Banner ---

    function renderWarningBanner() {
        // Data is in 0-1 decimal format
        const badHubs = currentData.filter(d =>
            (d.nghi_viec_ky_7d > d.tuyen_moi_7d) ||
            (d.nghi_viec_ky_14d > d.tuyen_moi_14d) ||
            (d.nghi_viec_ky_30d > d.tuyen_moi_30d)
        ).length;
        const badRegions = [...new Set(currentData.filter(d => d.ty_le_dap_ung > 0 && d.ty_le_dap_ung < 0.80).map(d => d.vung))].length;
        const badAMs = [...new Set(currentData.filter(d => d.ty_le_nghi_t5 > 0.15).map(d => d.am))].length;
        document.getElementById('bannerText').innerHTML =
            `<strong>CẢNH BÁO:</strong> ${badHubs} bưu cục có số Nghỉ > Tuyển | ${badRegions} vùng tỷ lệ đáp ứng < 80% | ${badAMs} AM tỷ lệ nghỉ việc T5 > 15%`;
    }

    function renderKPIs() {
        let totalHeadcount = 0;
        let totalDinhBien = 0;
        let t7H = 0, t14H = 0, t30H = 0;
        let t7A = 0, t14A = 0, t30A = 0;
        
        let sumAttrT4 = 0, countT4 = 0;
        let sumAttrT5 = 0, countT5 = 0;

        currentData.forEach(d => {
            totalHeadcount += d.slnv_hien_tai || 0;
            totalDinhBien += d.dinh_bien || 0;
            
            t7H += d.tuyen_moi_7d || 0;
            t14H += d.tuyen_moi_14d || 0;
            t30H += d.tuyen_moi_30d || 0;
            
            t7A += d.nghi_viec_ky_7d || 0;
            t14A += d.nghi_viec_ky_14d || 0;
            t30A += d.nghi_viec_ky_30d || 0;
            
            if(d.ty_le_nghi_t4) { sumAttrT4 += d.ty_le_nghi_t4; countT4++; }
            if(d.ty_le_nghi_t5) { sumAttrT5 += d.ty_le_nghi_t5; countT5++; }
        });

        const fulfillment = totalDinhBien ? (totalHeadcount / totalDinhBien * 100).toFixed(1) : 0;
        document.getElementById('kpi-headcount').innerText = `${totalHeadcount.toLocaleString()} / ${totalDinhBien.toLocaleString()}`;
        
        const fulfillEl = document.getElementById('kpi-fulfillment-rate');
        fulfillEl.innerText = `${fulfillment}%`;
        fulfillEl.className = fulfillment < 80 ? 'text-danger' : (fulfillment < 95 ? 'text-warning' : 'text-success');

        document.getElementById('kpi-hiring').innerText = `${t7H} / ${t14H} / ${t30H}`;
        document.getElementById('kpi-attrition').innerText = `${t7A} / ${t14A} / ${t30A}`;

        // attritionT5 stored as 0-1, multiply by 100 for display
        const avgT4 = countT4 ? (sumAttrT4 / countT4 * 100).toFixed(1) : 0;
        const avgT5 = countT5 ? (sumAttrT5 / countT5 * 100).toFixed(1) : 0;
        document.getElementById('kpi-attrition-rate').innerText = `${avgT4}% / ${avgT5}%`;
    }

    function renderSidebarKPIs() {
        let t30H = 0, t30A = 0, totalHC = 0, totalDB = 0, sumT5 = 0, cntT5 = 0;
        currentData.forEach(d => {
            t30H += d.tuyen_moi_30d || 0;
            t30A += d.nghi_viec_ky_30d || 0;
            totalHC += d.slnv_hien_tai || 0;
            totalDB += d.dinh_bien || 0;
            if (d.ty_le_nghi_t5) { sumT5 += d.ty_le_nghi_t5; cntT5++; }
        });
        const fillPct = totalDB ? (totalHC / totalDB * 100).toFixed(1) : '—';
        const avgT5   = cntT5 ? (sumT5 / cntT5 * 100).toFixed(1) : '—';
        const skpi1 = document.getElementById('skpi-attrition-t5');
        const skpi2 = document.getElementById('skpi-fulfill');
        const skpi3 = document.getElementById('skpi-hired');
        const skpi4 = document.getElementById('skpi-quit');
        if (skpi1) skpi1.innerText = avgT5 + '%';
        if (skpi2) skpi2.innerText = fillPct + '%';
        if (skpi3) skpi3.innerText = t30H.toLocaleString();
        if (skpi4) skpi4.innerText = t30A.toLocaleString();
    }

    // --- Helpers for Aggregation ---
    function aggregateData(data, keyFn) {
        const groups = {};
        data.forEach(d => {
            const key = keyFn(d);
            if(!key) return;
            if(!groups[key]) {
                groups[key] = {
                    key: key,
                    items: 0,
                    attritionT5Sum: 0,
                    fulfillmentSum: 0,
                    prodOver3mSum: 0,
                    t7H: 0, t14H: 0, t30H: 0,
                    t7A: 0, t14A: 0, t30A: 0,
                    slnv_duoi_3t: 0, slnv_tren_3t: 0, total_nv: 0,
                    meta: d // keep a reference for Region/Province mapping
                };
            }
            const g = groups[key];
            g.items++;
            g.attritionT5Sum += d.ty_le_nghi_t5 || 0;
            g.fulfillmentSum += d.ty_le_dap_ung || 0;
            g.prodOver3mSum += d.nang_suat_tren_3t || 0;
            
            g.t7H += d.tuyen_moi_7d || 0;
            g.t14H += d.tuyen_moi_14d || 0;
            g.t30H += d.tuyen_moi_30d || 0;
            
            g.t7A += d.nghi_viec_ky_7d || 0;
            g.t14A += d.nghi_viec_ky_14d || 0;
            g.t30A += d.nghi_viec_ky_30d || 0;

            g.slnv_duoi_3t += d.slnv_duoi_3t || 0;
            g.slnv_tren_3t += d.slnv_tren_3t || 0;
            g.total_nv += (d.slnv_duoi_3t || 0) + (d.slnv_tren_3t || 0);
        });

        // Compute averages and scores (data values are 0-1 decimals)
        return Object.values(groups).map(g => {
            g.attritionT5 = g.attritionT5Sum / g.items;  // 0–1
            g.fulfillment = g.fulfillmentSum / g.items;   // 0–1 (may exceed 1 if >100%)
            g.productivity = g.prodOver3mSum / g.items;   // raw delivery count
            g.diff7 = g.t7A - g.t7H;
            g.diff14 = g.t14A - g.t14H;
            g.diff30 = g.t30A - g.t30H;
            g.diffTotal = g.diff7 + g.diff14 + g.diff30;
            g.tenurePct = g.total_nv > 0 ? g.slnv_tren_3t / g.total_nv : 0;

            // Score: higher = worse
            //   attritionT5 in 0-1, e.g. 0.19 → multiply by 100 → 19 pts
            //   fulfillment in 0-1, e.g. 0.75 → (1-0.75)*100 = 25 pts (penalise low fill)
            //   diff penalises Nghỉ > Tuyển
            g.score = (g.attritionT5 * 100) + Math.max(0, (1 - g.fulfillment) * 100) + (g.diffTotal * 3);
            return g;
        });
    }

    function sortData(data, sortConfig) {
        if (!sortConfig || !sortConfig.column) {
            // Default sort by score descending (worst first)
            return data.sort((a, b) => b.score - a.score);
        }
        
        return data.sort((a, b) => {
            let valA = a[sortConfig.column] || 0;
            let valB = b[sortConfig.column] || 0;
            if (valA < valB) return sortConfig.asc ? -1 : 1;
            if (valA > valB) return sortConfig.asc ? 1 : -1;
            return 0;
        });
    }

    function formatPct(val) {
        // val is already 0-1 decimal (e.g. 0.19 = 19%)
        if (val === null || val === undefined || isNaN(val)) return '—';
        return (val * 100).toFixed(1) + '%';
    }

    function getColorClass(val, type) {
        if (type === 'attrition') {
            // val is 0-1: 0.15 = 15%
            return val > 0.15 ? 'vpill bad' : (val > 0.10 ? 'vpill warn' : 'vpill ok');
        }
        if (type === 'fulfillment') {
            // val is 0-1: 0.8 = 80%
            return val < 0.80 ? 'vpill bad' : (val < 0.95 ? 'vpill warn' : 'vpill ok');
        }
        if (type === 'tenure') {
            return val < 0.50 ? 'vpill bad' : 'vpill ok';
        }
        return '';
    }

    function renderDiffCol(diff) {
        if (diff > 0) return `<span class="diff-bad">⚠️ +${diff}</span>`;
        if (diff < 0) return `<span class="diff-good">✅ ${diff}</span>`;
        return `<span style="color:var(--muted)">0</span>`;
    }

    // --- Specific Renders ---
    
    function renderSpecificTable(tableId) {
        if (tableId === 'tableRegion') renderRegionLowlight();
        if (tableId === 'tableProvince') renderProvinceLowlight();
        if (tableId === 'tableAM') renderAMLowlight();
        if (tableId === 'tableHub') renderHubLowlight();
        if (tableId === 'tableHiring') renderHiringTable(document.querySelector('#tab-hiring .view-toggles button.active').getAttribute('data-view'));
        if (tableId === 'tableTenure') renderTenureTable(document.querySelector('#tab-tenure .view-toggles button.active').getAttribute('data-view'));
    }

    let regionDataCache = [];
    function renderRegionLowlight() {
        if (currentSort.tableId !== 'tableRegion') {
            regionDataCache = aggregateData(currentData, d => d.vung);
            regionDataCache.sort((a, b) => b.score - a.score);
            regionDataCache = regionDataCache.slice(0, 5); // Top 5
        }
        
        const sorted = sortData([...regionDataCache], currentSort.tableId === 'tableRegion' ? currentSort : null);
        const tbody = document.querySelector('#tableRegion tbody');
        tbody.innerHTML = sorted.map(g => `
            <tr>
                <td><strong>${g.key}</strong></td>
                <td><span class="${getColorClass(g.attritionT5, 'attrition')}">${formatPct(g.attritionT5)}</span></td>
                <td><span class="${getColorClass(g.fulfillment, 'fulfillment')}">${formatPct(g.fulfillment)}</span></td>
                <td>${g.productivity.toFixed(1)}</td>
                <td>${renderDiffCol(g.diff7)}</td>
                <td>${renderDiffCol(g.diff14)}</td>
                <td>${renderDiffCol(g.diff30)}</td>
                <td><span class="score-badge score-critical">${g.score.toFixed(0)}</span></td>
            </tr>
        `).join('');
    }

    let provinceDataCache = [];
    function renderProvinceLowlight() {
        if (currentSort.tableId !== 'tableProvince') {
            provinceDataCache = aggregateData(currentData, d => d.tinh);
            provinceDataCache.sort((a, b) => b.score - a.score);
            provinceDataCache = provinceDataCache.slice(0, 10);
        }
        
        const sorted = sortData([...provinceDataCache], currentSort.tableId === 'tableProvince' ? currentSort : null);
        const tbody = document.querySelector('#tableProvince tbody');
        tbody.innerHTML = sorted.map(g => `
            <tr>
                <td><strong>${g.key}</strong></td>
                <td>${g.meta.vung}</td>
                <td><span class="${getColorClass(g.attritionT5, 'attrition')}">${formatPct(g.attritionT5)}</span></td>
                <td><span class="${getColorClass(g.fulfillment, 'fulfillment')}">${formatPct(g.fulfillment)}</span></td>
                <td>${g.productivity.toFixed(1)}</td>
                <td>${renderDiffCol(g.diff7)}</td>
                <td>${renderDiffCol(g.diff30)}</td>
                <td><span class="score-badge score-critical">${g.score.toFixed(0)}</span></td>
            </tr>
        `).join('');
    }

    let amDataCache = [];
    function renderAMLowlight() {
        if (currentSort.tableId !== 'tableAM') {
            amDataCache = aggregateData(currentData, d => d.am);
            amDataCache.sort((a, b) => b.score - a.score);
            amDataCache = amDataCache.slice(0, 10);
        }
        
        const sorted = sortData([...amDataCache], currentSort.tableId === 'tableAM' ? currentSort : null);
        const tbody = document.querySelector('#tableAM tbody');
        tbody.innerHTML = sorted.map(g => `
            <tr>
                <td><strong>${g.key}</strong></td>
                <td>${g.meta.tinh}</td>
                <td class="${getColorClass(g.attritionT5, 'attrition')}">${formatPct(g.attritionT5)}</td>
                <td class="${getColorClass(g.fulfillment, 'fulfillment')}">${formatPct(g.fulfillment)}</td>
                <td>${g.productivity.toFixed(1)}</td>
                <td>${renderDiffCol(g.diff30)}</td>
                <td>${g.score.toFixed(1)}</td>
            </tr>
        `).join('');
    }

    let hubDataCache = [];
    let hubCriteria = 'score'; // default sort criteria

    function buildHubData() {
        return currentData.map(d => {
            const diff7  = (d.nghi_viec_ky_7d  || 0) - (d.tuyen_moi_7d  || 0);
            const diff14 = (d.nghi_viec_ky_14d || 0) - (d.tuyen_moi_14d || 0);
            const diff30 = (d.nghi_viec_ky_30d || 0) - (d.tuyen_moi_30d || 0);
            const diffTotal = diff7 + diff14 + diff30;
            // Data is 0-1 decimal. ty_le_dap_ung > 1 means overstaffed (not a problem)
            const fulfill = d.ty_le_dap_ung || 0;
            const score = (d.ty_le_nghi_t5 * 100)              // e.g. 0.19*100 = 19pts
                        + Math.max(0, (1 - fulfill) * 100)      // penalise under-staffed only
                        + (diffTotal * 3);                      // penalise net attrition
            const total_nv = (d.slnv_duoi_3t || 0) + (d.slnv_tren_3t || 0);
            return {
                key:          d.buu_cuc,
                vung:         d.vung,
                tinh:         d.tinh,
                am:           d.am,
                attritionT5:  d.ty_le_nghi_t5   || 0,
                attritionT4:  d.ty_le_nghi_t4   || 0,
                fulfillment:  fulfill,
                soThieu:      d.so_thieu        || 0,
                productivity: d.nang_suat_tren_3t || 0,
                t7H: d.tuyen_moi_7d  || 0, t7A: d.nghi_viec_ky_7d  || 0, diff7,
                t14H: d.tuyen_moi_14d || 0, t14A: d.nghi_viec_ky_14d || 0, diff14,
                t30H: d.tuyen_moi_30d || 0, t30A: d.nghi_viec_ky_30d || 0, diff30,
                slnv:         d.slnv_hien_tai   || 0,
                slnv_tren_3t: d.slnv_tren_3t    || 0,
                tenurePct:    d.ty_le_tren_3t   || 0,
                total_nv,
                score
            };
        });
    }

    function renderHubLowlight() {
        const allHubs = buildHubData();

        // Update summary cards
        const criticalHubs  = allHubs.filter(h => h.diff7 > 0 || h.diff14 > 0 || h.diff30 > 0).length;
        const warningHubs   = allHubs.filter(h => h.fulfillment > 0 && h.fulfillment < 0.80).length;
        const tenureBadHubs = allHubs.filter(h => h.tenurePct < 0.50 && h.total_nv > 0).length;
        document.getElementById('hubCriticalCount').innerText = criticalHubs;
        document.getElementById('hubWarningCount').innerText  = warningHubs;
        document.getElementById('hubTenureCount').innerText   = tenureBadHubs;

        // Get controls
        const topLimit = parseInt(document.getElementById('hubTopLimit')?.value || 30);
        const onlyBad  = document.getElementById('hubOnlyBad')?.checked ?? true;

        // Filter: show only hubs with at least one problem flag
        let filtered = onlyBad
            ? allHubs.filter(h =>
                h.diff7 > 0 || h.diff14 > 0 || h.diff30 > 0 ||
                (h.fulfillment > 0 && h.fulfillment < 0.80) ||
                h.attritionT5 > 0.10 ||
                (h.tenurePct < 0.50 && h.total_nv > 0)
              )
            : allHubs;

        // Sort by criteria
        if (currentSort.tableId === 'tableHub' && currentSort.column) {
            const col = currentSort.column;
            filtered.sort((a, b) => {
                // For pct and fulfillment: ascending is "worse"
                const aVal = a[col] ?? 0;
                const bVal = b[col] ?? 0;
                return currentSort.asc ? aVal - bVal : bVal - aVal;
            });
        } else {
            switch(hubCriteria) {
                case 'attritionT5':    filtered.sort((a,b) => b.attritionT5 - a.attritionT5); break;
                case 'fulfillment_asc':filtered.sort((a,b) => a.fulfillment - b.fulfillment); break;
                case 'productivity':   filtered.sort((a,b) => a.productivity - b.productivity); break;
                case 'diff30':         filtered.sort((a,b) => b.diff30 - a.diff30); break;
                case 'tenurePct_asc':  filtered = filtered.filter(h => h.tenurePct < 0.5 && h.total_nv > 0).sort((a,b) => a.tenurePct - b.tenurePct); break;
                default:               filtered.sort((a,b) => b.score - a.score); break;
            }
        }

        const shown = filtered.slice(0, topLimit);
        document.getElementById('hubTotalShown').innerText = shown.length;

        const tbody = document.querySelector('#tableHub tbody');

        const diffCell = (hire, quit, diff) => {
            const cls = diff > 0 ? 'diff-col bad' : 'diff-col good';
            const sign = diff > 0 ? `+${diff} ⚠️` : (diff < 0 ? `${diff} ✅` : `0`);
            return `<td class="text-center">${hire}</td><td class="text-center">${quit}</td><td class="text-center"><span class="${cls}">${sign}</span></td>`;
        };

        const scoreBadge = (score) => {
            const cls = score > 150 ? 'score-critical' : (score > 80 ? 'score-warning' : 'score-ok');
            return `<span class="score-badge ${cls}">${score.toFixed(0)}</span>`;
        };

        const rankBadge = (i) => {
            const cls = i < 3 ? 'rank-danger' : (i < 10 ? 'rank-warning' : 'rank-normal');
            return `<span class="rank-badge ${cls}">${i + 1}</span>`;
        };

        tbody.innerHTML = shown.map((g, i) => {
            const rowCls = (g.diff30 > 0 && g.diff14 > 0) ? 'bg-danger-light' : (g.fulfillment < 0.8 ? 'bg-warning-light' : '');
            return `
            <tr class="${rowCls}">
                <td class="col-num">${rankBadge(i)}</td>
                <td class="hub-name-cell">${g.key}</td>
                <td>${g.vung}</td>
                <td>${g.tinh}</td>
                <td>${g.am}</td>
                <td class="${getColorClass(g.attritionT5, 'attrition')}">${formatPct(g.attritionT5)}</td>
                <td class="${getColorClass(g.attritionT4, 'attrition')}">${formatPct(g.attritionT4)}</td>
                <td class="${getColorClass(g.fulfillment, 'fulfillment')}">${formatPct(g.fulfillment)}</td>
                <td class="${g.soThieu > 0 ? 'text-danger' : ''}">${g.soThieu > 0 ? '-'+g.soThieu : g.soThieu}</td>
                <td>${g.productivity.toFixed(1)}</td>
                ${diffCell(g.t7H, g.t7A, g.diff7)}
                ${diffCell(g.t14H, g.t14A, g.diff14)}
                ${diffCell(g.t30H, g.t30A, g.diff30)}
                <td class="text-center">${g.slnv}</td>
                <td class="${getColorClass(g.tenurePct, 'tenure')}">${formatPct(g.tenurePct)}</td>
                <td>${scoreBadge(g.score)}</td>
            </tr>`;
        }).join('');
    }

    // Bind criteria tab buttons
    document.querySelectorAll('.criteria-btn').forEach(btn => {
        btn.addEventListener('click', e => {
            document.querySelectorAll('.criteria-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            hubCriteria = e.currentTarget.getAttribute('data-criteria');
            currentSort = { column: null, asc: true, tableId: null }; // reset column sort
            renderHubLowlight();
        });
    });

    // Bind hub top limit and onlyBad controls
    document.getElementById('hubTopLimit')?.addEventListener('change', () => renderHubLowlight());
    document.getElementById('hubOnlyBad')?.addEventListener('change', () => renderHubLowlight());

    // --- Hiring vs Attrition ---
    let hiringDataCache = [];
    function renderHiringTable(viewType) {
        document.getElementById('thHiringEntity').innerText = viewType === 'hub' ? 'Bưu Cục' : (viewType === 'am' ? 'AM' : 'Tỉnh');
        
        if (currentSort.tableId !== 'tableHiring') {
            if (viewType === 'hub') {
                hiringDataCache = currentData.map(d => ({
                    key: d.buu_cuc,
                    t7H: d.tuyen_moi_7d, t7A: d.nghi_viec_ky_7d, diff7: d.nghi_viec_ky_7d - d.tuyen_moi_7d,
                    t14H: d.tuyen_moi_14d, t14A: d.nghi_viec_ky_14d, diff14: d.nghi_viec_ky_14d - d.tuyen_moi_14d,
                    t30H: d.tuyen_moi_30d, t30A: d.nghi_viec_ky_30d, diff30: d.nghi_viec_ky_30d - d.tuyen_moi_30d,
                }));
            } else {
                const keyFn = viewType === 'am' ? d => d.am : d => d.tinh;
                hiringDataCache = aggregateData(currentData, keyFn);
            }
            // Sort by bad diff
            hiringDataCache.sort((a, b) => (b.diff30 + b.diff14 + b.diff7) - (a.diff30 + a.diff14 + a.diff7));
        }

        const sorted = hiringDataCache; // Add proper sorting logic if columns are sortable
        const tbody = document.querySelector('#tableHiring tbody');
        
        const renderCell = (h, a, d) => `
            <td>${h}</td>
            <td>${a}</td>
            <td class="${getColorClass(d, 'diff')}">${d > 0 ? '+'+d : d}</td>
        `;

        tbody.innerHTML = sorted.slice(0, 50).map(g => `
            <tr class="${g.diff30 > 0 ? 'bg-danger-light' : ''}">
                <td><strong>${g.key}</strong></td>
                ${renderCell(g.t7H, g.t7A, g.diff7)}
                ${renderCell(g.t14H, g.t14A, g.diff14)}
                ${renderCell(g.t30H, g.t30A, g.diff30)}
            </tr>
        `).join('');
    }

    // --- Tenure Analysis ---
    let tenureDataCache = [];
    function renderTenureTable(viewType) {
        document.getElementById('thTenureEntity').innerText = viewType === 'hub' ? 'Bưu Cục' : (viewType === 'am' ? 'AM' : 'Tỉnh');
        
        if (currentSort.tableId !== 'tableTenure') {
            if (viewType === 'hub') {
                tenureDataCache = currentData.map(d => {
                    const total = d.slnv_duoi_3t + d.slnv_tren_3t;
                    const pct = d.ty_le_tren_3t;
                    return {
                        key: d.buu_cuc,
                        total: total,
                        under3m: d.slnv_duoi_3t,
                        over3m: d.slnv_tren_3t,
                        pct: pct,
                        gap: 0.5 - pct
                    };
                });
            } else {
                const keyFn = viewType === 'am' ? d => d.am : d => d.tinh;
                tenureDataCache = aggregateData(currentData, keyFn).map(g => ({
                    key: g.key,
                    total: g.total_nv,
                    under3m: g.slnv_duoi_3t,
                    over3m: g.slnv_tren_3t,
                    pct: g.tenurePct,
                    gap: 0.5 - g.tenurePct
                }));
            }
            
            // Filter only bad ones (< 50%)
            tenureDataCache = tenureDataCache.filter(g => g.pct < 0.5 && g.total > 0);
            
            // Sort by lowest pct (worst first)
            tenureDataCache.sort((a, b) => a.pct - b.pct);
        }
        
        const sorted = sortData([...tenureDataCache], currentSort.tableId === 'tableTenure' ? currentSort : null);
        const tbody = document.querySelector('#tableTenure tbody');
        
        tbody.innerHTML = sorted.map(g => `
            <tr>
                <td><strong>${g.key}</strong></td>
                <td>${g.total}</td>
                <td>${g.under3m}</td>
                <td>${g.over3m}</td>
                <td class="text-danger font-weight-bold">${formatPct(g.pct)}</td>
                <td class="text-danger">-${formatPct(g.gap)}</td>
            </tr>
        `).join('');
    }

    // ===== CHARTS =====
    let chartAttrition = null;
    let chartProductivity = null;

    function renderCharts() {
        // Aggregate by region
        const regionMap = {};
        currentData.forEach(d => {
            const v = d.vung;
            if (!v) return;
            if (!regionMap[v]) {
                regionMap[v] = {
                    nghi_nv_7d: 0, nghi_nv_14d: 0, nghi_nv_30d: 0,
                    nghi_nv_60d: 0, nghi_nv_90d: 0, nghi_nv_over_90d: 0,
                    nang_suat_duoi_3t_sum: 0, nang_suat_tren_3t_sum: 0, count: 0
                };
            }
            const g = regionMap[v];
            g.nghi_nv_7d        += d.nghi_nv_7d        || 0;
            g.nghi_nv_14d       += d.nghi_nv_14d       || 0;
            g.nghi_nv_30d       += d.nghi_nv_30d       || 0;
            g.nghi_nv_60d       += d.nghi_nv_60d       || 0;
            g.nghi_nv_90d       += d.nghi_nv_90d       || 0;
            g.nghi_nv_over_90d  += d.nghi_nv_over_90d  || 0;
            g.nang_suat_duoi_3t_sum += d.nang_suat_duoi_3t || 0;
            g.nang_suat_tren_3t_sum += d.nang_suat_tren_3t || 0;
            g.count++;
        });

        const labels   = Object.keys(regionMap).sort();
        const doraBlue = '#00A0E9';

        // ---- Chart 1: Nghỉ việc theo thâm niên (stacked bar) ----
        const c1 = document.getElementById('attritionTenureChart');
        if (c1) {
            if (chartAttrition) chartAttrition.destroy();
            const palette = ['#ef4444','#f97316','#f59e0b','#10b981','#3b82f6','#8b5cf6'];
            const tenureLabels = ['≤7 ngày','7-14 ngày','15-30 ngày','31-60 ngày','61-90 ngày','>90 ngày'];
            const tenureKeys   = ['nghi_nv_7d','nghi_nv_14d','nghi_nv_30d','nghi_nv_60d','nghi_nv_90d','nghi_nv_over_90d'];
            chartAttrition = new Chart(c1, {
                type: 'bar',
                data: {
                    labels,
                    datasets: tenureKeys.map((key, i) => ({
                        label: tenureLabels[i],
                        data: labels.map(v => regionMap[v][key]),
                        backgroundColor: palette[i],
                        borderRadius: i === tenureKeys.length - 1 ? { topLeft: 4, topRight: 4 } : 0,
                        stack: 'attrition'
                    }))
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: '#3B5F8A', font: { size: 11 }, padding: 12, boxWidth: 12 }
                        },
                        tooltip: { mode: 'index', intersect: false }
                    },
                    scales: {
                        x: { stacked: true, ticks: { color: '#3B5F8A', font: { size: 11 } }, grid: { display: false } },
                        y: { stacked: true, ticks: { color: '#7EA8CA', font: { size: 11 } }, grid: { color: '#EFF8FF' } }
                    }
                }
            });
        }

        // ---- Chart 2: Năng suất Giao (<3T vs >3T) ----
        const c2 = document.getElementById('productivityChart');
        if (c2) {
            if (chartProductivity) chartProductivity.destroy();
            chartProductivity = new Chart(c2, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [
                        {
                            label: 'Năng suất < 3 tháng thâm niên',
                            data: labels.map(v => regionMap[v].count ? (regionMap[v].nang_suat_duoi_3t_sum / regionMap[v].count).toFixed(1) : 0),
                            backgroundColor: '#BAE6FD',
                            borderColor: '#00A0E9',
                            borderWidth: 1.5,
                            borderRadius: 4
                        },
                        {
                            label: 'Năng suất > 3 tháng thâm niên',
                            data: labels.map(v => regionMap[v].count ? (regionMap[v].nang_suat_tren_3t_sum / regionMap[v].count).toFixed(1) : 0),
                            backgroundColor: '#0EA5E9',
                            borderColor: '#007DC0',
                            borderWidth: 1.5,
                            borderRadius: 4
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: '#3B5F8A', font: { size: 11 }, padding: 12, boxWidth: 12 }
                        },
                        tooltip: { mode: 'index', intersect: false }
                    },
                    scales: {
                        x: { ticks: { color: '#3B5F8A', font: { size: 11 } }, grid: { display: false } },
                        y: {
                            ticks: { color: '#7EA8CA', font: { size: 11 } },
                            grid: { color: '#EFF8FF' },
                            title: { display: true, text: 'Đơn/người TB', color: '#7EA8CA', font: { size: 11 } }
                        }
                    }
                }
            });
        }
    }
});
