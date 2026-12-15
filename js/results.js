// Round 3: the results table (sorts by column) and the side-by-side comparison.
// The table follows the Explore filters. The comparison uses all sales with a valid price.
(function () {
  'use strict';

  var S = window.CampusSales;
  var allRows = [];
  var matchedRows = [];
  var sort = { key: 'median', dir: 'desc' };

  var ICONS = {
    none: '<svg viewBox="0 0 12 12" aria-hidden="true" class="sort-icon"><path d="M3 4.5 6 2l3 2.5M3 7.5 6 10l3-2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    asc: '<svg viewBox="0 0 12 12" aria-hidden="true" class="sort-icon"><path d="M3 7.5 6 4.5l3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    desc: '<svg viewBox="0 0 12 12" aria-hidden="true" class="sort-icon"><path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function el(id) { return document.getElementById(id); }

  // ---------- Results table ----------

  function cityTotals(list) {
    var groups = S.groupBy(list, function (r) { return r.city; });
    return Object.keys(groups).map(function (name) {
      return {
        name: name,
        sales: groups[name].length,
        median: S.median(groups[name].map(function (r) { return r.price; }))
      };
    });
  }

  function sortItems(items) {
    var sign = sort.dir === 'asc' ? 1 : -1;
    return items.slice().sort(function (a, b) {
      if (sort.key === 'city') {
        return sign * a.name.localeCompare(b.name);
      }
      var diff = sort.key === 'sales' ? a.sales - b.sales : a.median - b.median;
      return sign * diff || a.name.localeCompare(b.name);
    });
  }

  function updateHeaders() {
    document.querySelectorAll('#city-table th[data-key]').forEach(function (th) {
      var key = th.getAttribute('data-key');
      var active = key === sort.key;
      th.setAttribute('aria-sort', active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
      th.querySelector('.sort-icon-slot').innerHTML = active ? ICONS[sort.dir] : ICONS.none;
    });
  }

  function renderTable() {
    updateHeaders();
    var body = el('city-body');
    body.innerHTML = '';
    var items = sortItems(cityTotals(matchedRows));
    if (items.length === 0) {
      var empty = document.createElement('tr');
      var cell = document.createElement('td');
      cell.colSpan = 3;
      cell.textContent = 'No cities match the filters.';
      empty.appendChild(cell);
      body.appendChild(empty);
      return;
    }
    items.forEach(function (item) {
      var tr = document.createElement('tr');
      addCell(tr, 'City', item.name);
      addCell(tr, 'Sales', item.sales.toLocaleString('en-US'));
      addCell(tr, 'Median sale price', S.fmtMoney(item.median));
      body.appendChild(tr);
    });
  }

  function addCell(tr, label, text) {
    var td = document.createElement('td');
    td.setAttribute('data-label', label);
    td.textContent = text;
    tr.appendChild(td);
  }

  function bindTable() {
    document.querySelectorAll('#city-table th[data-key]').forEach(function (th) {
      th.querySelector('button').addEventListener('click', function () {
        var key = th.getAttribute('data-key');
        if (sort.key === key) {
          sort.dir = sort.dir === 'asc' ? 'desc' : 'asc';
        } else {
          sort.key = key;
          sort.dir = key === 'city' ? 'asc' : 'desc';
        }
        renderTable();
      });
    });
  }

  // ---------- Side-by-side comparison ----------

  function fillCompare(id, campuses, cities, selected) {
    var select = el(id);
    select.innerHTML = '';
    [['Campus areas', 'campus', campuses], ['Cities', 'city', cities]].forEach(function (group) {
      var og = document.createElement('optgroup');
      og.label = group[0];
      group[2].forEach(function (name) {
        var opt = document.createElement('option');
        opt.value = group[1] + '|' + name;
        opt.textContent = name;
        if (opt.value === selected) { opt.selected = true; }
        og.appendChild(opt);
      });
      select.appendChild(og);
    });
  }

  function metricsFor(value) {
    var parts = value.split('|');
    var type = parts[0];
    var name = parts.slice(1).join('|');
    var list = allRows.filter(function (r) {
      if (!S.isValidPrice(r)) { return false; }
      return type === 'campus' ? r.university === name : r.city === name;
    });
    var days = list.map(S.daysOnMarket).filter(function (d) { return d !== null; });
    return {
      name: name,
      sales: list.length,
      median: list.length ? S.median(list.map(function (r) { return r.price; })) : null,
      days: days.length ? S.median(days) : null
    };
  }

  function renderCompare() {
    var a = metricsFor(el('cmp-a').value);
    var b = metricsFor(el('cmp-b').value);
    el('cmp-head-a').textContent = a.name;
    el('cmp-head-b').textContent = b.name;
    var rowsData = [
      ['Sales', a.sales.toLocaleString('en-US'), b.sales.toLocaleString('en-US')],
      ['Median sale price', a.median === null ? '—' : S.fmtMoney(a.median), b.median === null ? '—' : S.fmtMoney(b.median)],
      ['Median days on market', a.days === null ? '—' : S.fmtNum(a.days), b.days === null ? '—' : S.fmtNum(b.days)]
    ];
    var body = el('cmp-body');
    body.innerHTML = '';
    rowsData.forEach(function (row) {
      var tr = document.createElement('tr');
      addCell(tr, 'Measure', row[0]);
      addCell(tr, a.name, row[1]);
      addCell(tr, b.name, row[2]);
      body.appendChild(tr);
    });
  }

  function bindCompare() {
    el('cmp-a').addEventListener('change', renderCompare);
    el('cmp-b').addEventListener('change', renderCompare);
  }

  // ---------- Setup ----------

  document.addEventListener('sales-data-ready', function (event) {
    allRows = event.detail;
    var campuses = Object.keys(S.groupBy(allRows, function (r) { return r.university; })).sort();
    var cities = Object.keys(S.groupBy(allRows, function (r) { return r.city; })).sort();
    fillCompare('cmp-a', campuses, cities, 'city|Champaign, IL');
    fillCompare('cmp-b', campuses, cities, 'city|Madison, WI');
    renderCompare();
  });

  document.addEventListener('explore-updated', function (event) {
    matchedRows = event.detail;
    renderTable();
  });

  bindTable();
  bindCompare();
  updateHeaders();
})();
