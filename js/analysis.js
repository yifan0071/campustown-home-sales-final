// Round 1: answers Q1 to Q6, computed in the browser from data/college_town_home_sales.csv.
// Rules (from docs/data_description_sheet.md and the assignment):
// - Valid price: sale_price from 10,000 to 5,000,000 inclusive.
// - Q2 uses all rows. Q1, Q4, Q5, Q6 use valid-price rows.
// - Days on market = contract_date minus list_date, only rows with both dates.
// - City = city and state. Campus area = the university column.
// - Medians unless a question asks for the mean. Ties are all reported.
(function () {
  'use strict';

  var DATA_URL = 'data/college_town_home_sales.csv';
  var MIN_PRICE = 10000;
  var MAX_PRICE = 5000000;
  // Palette colors are defined once, in css/style.css, and read here so charts match the page.
  var ACCENT = cssVar('--accent') || '#b45309';
  var QUIET = cssVar('--quiet') || '#94a3b8';
  var BLUE = cssVar('--blue') || '#1e40af';
  // Chart text and grid colors come from the page theme (see css/style.css).
  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function txt() { return cssVar('--chart-text'); }
  function grid() { return cssVar('--chart-grid'); }

  // Shared chart look: Inter font, theme colors, and tooltips that match the page.
  // Value labels show on highlighted bars only (see the datalabels option in barChart).
  function setChartDefaults() {
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
    Chart.defaults.color = txt();
    Chart.defaults.borderColor = grid();
    var tip = Chart.defaults.plugins.tooltip;
    tip.backgroundColor = cssVar('--panel');
    tip.titleColor = cssVar('--text');
    tip.bodyColor = cssVar('--text');
    tip.borderColor = cssVar('--line');
    tip.borderWidth = 1;
    tip.cornerRadius = 6;
    tip.padding = 10;
    tip.titleFont = { weight: '600' };
    if (typeof ChartDataLabels !== 'undefined' && !Chart.registry.plugins.get('datalabels')) {
      Chart.register(ChartDataLabels);
    }
    Chart.defaults.plugins.datalabels = { display: false };
  }

  // Removes the chart already on a canvas, so it can be drawn again.
  function destroyChart(canvasId) {
    var old = Chart.getChart(document.getElementById(canvasId));
    if (old) { old.destroy(); }
  }

  var moneyFormat = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0
  });

  // ---------- Parsing ----------

  // Small CSV parser that handles quoted fields with commas and "" escapes.
  function parseCSV(text) {
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;
    var i = 0;
    while (i < text.length) {
      var c = text.charAt(i);
      if (inQuotes) {
        if (c === '"') {
          if (text.charAt(i + 1) === '"') { field += '"'; i++; }
          else { inQuotes = false; }
        } else {
          field += c;
        }
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ',') {
        row.push(field);
        field = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && text.charAt(i + 1) === '\n') { i++; }
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += c;
      }
      i++;
    }
    if (field !== '' || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    var header = rows.shift();
    return rows.map(function (cells) {
      var obj = {};
      header.forEach(function (name, idx) {
        obj[name] = cells[idx] !== undefined ? cells[idx] : '';
      });
      return obj;
    });
  }

  function toNumber(text) {
    if (text === undefined || text === null || String(text).trim() === '') { return null; }
    var n = Number(text);
    return isNaN(n) ? null : n;
  }

  function toRecord(o) {
    return {
      city: o.city + ', ' + o.state,
      university: o.university,
      price: toNumber(o.sale_price),
      tax: toNumber(o.tax_annual_amount),
      beds: toNumber(o.beds),
      miles: toNumber(o.miles_to_campus),
      area: toNumber(o.living_area_sqft),
      basement: toNumber(o.has_basement),
      lat: toNumber(o.latitude),
      lon: toNumber(o.longitude),
      listDate: o.list_date,
      contractDate: o.contract_date,
      saleDate: o.sale_date
    };
  }

  // ---------- Rules ----------

  function isValidPrice(r) {
    return r.price !== null && r.price >= MIN_PRICE && r.price <= MAX_PRICE;
  }

  // Whole days from list_date to contract_date. Null when either date is blank.
  function daysOnMarket(r) {
    if (!r.listDate || !r.contractDate) { return null; }
    var days = (Date.parse(r.contractDate) - Date.parse(r.listDate)) / 86400000;
    return isNaN(days) ? null : days;
  }

  function yearOf(r) {
    return r.saleDate ? r.saleDate.slice(0, 4) : null;
  }

  // ---------- Statistics ----------

  function median(values) {
    if (values.length === 0) { return null; }
    var s = values.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }

  function mean(values) {
    var total = 0;
    values.forEach(function (v) { total += v; });
    return total / values.length;
  }

  // Groups items by a key function. Items whose key is null are left out.
  function groupBy(items, keyFn) {
    var groups = {};
    items.forEach(function (item) {
      var key = keyFn(item);
      if (key === null) { return; }
      if (!groups[key]) { groups[key] = []; }
      groups[key].push(item);
    });
    return groups;
  }

  // Returns the best value and every name that ties for it.
  function extreme(items, direction) {
    var values = items.map(function (i) { return i.value; });
    var best = direction === 'max' ? Math.max.apply(null, values) : Math.min.apply(null, values);
    var names = items.filter(function (i) { return i.value === best; }).map(function (i) { return i.name; });
    return { value: best, names: names };
  }

  function sortByValue(items, descending) {
    return items.slice().sort(function (a, b) {
      return descending ? b.value - a.value : a.value - b.value;
    });
  }

  // ---------- Formatting ----------

  function fmtMoney(x) { return moneyFormat.format(Math.round(x)); }
  function fmtPct(x) { return x.toFixed(1) + '%'; }
  function fmtNum(x) { return x.toFixed(1); }

  function joinNames(names) {
    if (names.length <= 2) { return names.join(' and '); }
    return names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1];
  }

  // Picks the singular or plural word, so "is" and "are" match the number of names.
  function pick(names, singular, plural) {
    return names.length === 1 ? singular : plural;
  }

  // ---------- Chart helpers ----------

  function setAnswer(id, html) {
    document.getElementById(id).innerHTML = html;
  }

  function barChart(canvasId, labels, datasets, options) {
    var horizontal = options.horizontal !== false;
    var valueLabel = options.valueLabel;
    var valueFormat = options.valueFormat || function (v) { return String(v); };
    destroyChart(canvasId);
    return new Chart(document.getElementById(canvasId), {
      type: 'bar',
      data: { labels: labels, datasets: datasets },
      options: {
        indexAxis: horizontal ? 'y' : 'x',
        responsive: true,
        maintainAspectRatio: false,
        // Room on the right for the value label of the longest bar.
        layout: { padding: { right: horizontal ? 56 : 0, top: horizontal ? 0 : 16 } },
        plugins: {
          datalabels: {
            display: function (ctx) {
              var dataset = ctx && ctx.dataset;
              if (!dataset) { return false; }
              var colors = dataset.backgroundColor;
              return Array.isArray(colors) && colors[ctx.dataIndex] === ACCENT;
            },
            anchor: 'end',
            align: 'end',
            color: txt(),
            font: { weight: '600' },
            formatter: function (value) { return valueFormat(value); }
          },
          legend: { display: datasets.length > 1, labels: { color: txt() } },
          title: { display: true, text: options.title, color: txt(), font: { size: 15 } },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                var v = horizontal ? ctx.parsed.x : ctx.parsed.y;
                return ctx.dataset.label + ': ' + valueFormat(v);
              }
            }
          }
        },
        scales: {
          x: {
            type: horizontal ? 'linear' : 'category',
            title: { display: true, text: horizontal ? valueLabel : options.categoryLabel, color: txt() },
            ticks: {
              color: txt(),
              maxRotation: 0,
              autoSkipPadding: 12,
              callback: horizontal
                ? function (v) { return valueFormat(v); }
                : function (v) { return this.getLabelForValue(v); }
            },
            grid: { color: grid() }
          },
          y: {
            type: horizontal ? 'category' : 'linear',
            title: { display: true, text: horizontal ? options.categoryLabel : valueLabel, color: txt() },
            ticks: {
              color: txt(),
              callback: horizontal
                ? function (v) { return this.getLabelForValue(v); }
                : function (v) { return valueFormat(v); }
            },
            grid: { color: grid() }
          }
        }
      }
    });
  }

  function colorsFor(names, highlighted) {
    return names.map(function (n) { return highlighted.indexOf(n) >= 0 ? ACCENT : QUIET; });
  }

  // ---------- Q1 to Q6 ----------

  function runQ1(rows) {
    var valid = rows.filter(isValidPrice);
    var groups = groupBy(valid, function (r) { return r.city; });
    var items = Object.keys(groups).map(function (k) {
      return { name: k, value: median(groups[k].map(function (r) { return r.price; })), n: groups[k].length };
    });
    var sorted = sortByValue(items, true);
    var top = extreme(items, 'max');

    setAnswer('q1-answer',
      '<strong>' + joinNames(top.names) + '</strong> ' + pick(top.names, 'has', 'have') + ' the highest median sale price, at ' +
      fmtMoney(top.value) + '. The chart shows the median for all ' + items.length + ' cities, using sales from ' +
      fmtMoney(MIN_PRICE) + ' to ' + fmtMoney(MAX_PRICE) + '.');

    barChart('q1-chart', sorted.map(function (i) { return i.name; }), [{
      label: 'Median sale price',
      data: sorted.map(function (i) { return i.value; }),
      backgroundColor: colorsFor(sorted.map(function (i) { return i.name; }), top.names)
    }], {
      title: 'Median sale price by city',
      valueLabel: 'Median sale price (USD)',
      categoryLabel: 'City',
      valueFormat: fmtMoney
    });
  }

  function runQ2(rows) {
    var withPrice = rows.filter(function (r) { return r.price !== null; });
    var groups = groupBy(withPrice, function (r) { return r.city; });
    var items = Object.keys(groups).map(function (k) {
      var prices = groups[k].map(function (r) { return r.price; });
      var m = mean(prices);
      var md = median(prices);
      return { name: k, value: (m - md) / md, mean: m, median: md, prices: prices };
    });
    var top = extreme(items, 'max');
    var topCity = items.filter(function (i) { return i.value === top.value; })[0];
    var big = topCity.prices.filter(function (p) { return p > MAX_PRICE; });
    var maxPrice = Math.max.apply(null, topCity.prices);
    var meanWithout = mean(topCity.prices.filter(function (p) { return p <= MAX_PRICE; }));

    var cause;
    if (big.length > 0) {
      cause = 'The gap comes from the high end of the market: ' + big.length +
        ' sale' + (big.length === 1 ? ' is' : 's are') + ' above ' + fmtMoney(MAX_PRICE) +
        ', and the largest is ' + fmtMoney(maxPrice) + '. Leaving out those sales, the mean would be ' +
        fmtMoney(meanWithout) + '.';
    } else {
      cause = 'No sale in this city is above ' + fmtMoney(MAX_PRICE) + ', so the gap comes from the spread of prices.';
    }

    setAnswer('q2-answer',
      '<strong>' + joinNames(top.names) + '</strong> ' + pick(top.names, 'has', 'have') + ' the largest gap between mean and median, at ' +
      fmtPct(top.value * 100) + ' of the median (mean ' + fmtMoney(topCity.mean) + ', median ' +
      fmtMoney(topCity.median) + '). ' + cause);

    var points = items.map(function (i) { return { x: i.median, y: i.mean, name: i.name }; });
    destroyChart('q2-chart');
    new Chart(document.getElementById('q2-chart'), {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'City',
          data: points,
          backgroundColor: points.map(function (p) { return top.names.indexOf(p.name) >= 0 ? ACCENT : QUIET; }),
          pointRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: { display: true, text: 'Mean vs median sale price by city (all rows)', color: txt(), font: { size: 15 } },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                var p = ctx.raw;
                return p.name + ': median ' + fmtMoney(p.x) + ', mean ' + fmtMoney(p.y);
              }
            }
          }
        },
        scales: {
          x: { title: { display: true, text: 'Median sale price (USD)', color: txt() }, ticks: { color: txt(), callback: function (v) { return fmtMoney(v); } }, grid: { color: grid() } },
          y: { title: { display: true, text: 'Mean sale price (USD)', color: txt() }, ticks: { color: txt(), callback: function (v) { return fmtMoney(v); } }, grid: { color: grid() } }
        }
      }
    });
  }

  function rankByMean(groups) {
    var means = Object.keys(groups).map(function (k) { return { name: k, value: mean(groups[k]) }; });
    var sorted = sortByValue(means, true);
    var ranks = {};
    sorted.forEach(function (item, idx) { ranks[item.name] = idx + 1; });
    return ranks;
  }

  function runQ3(rows) {
    var allGroups = groupBy(rows.filter(function (r) { return r.price !== null; }), function (r) { return r.city; });
    var priceGroups = {};
    Object.keys(allGroups).forEach(function (k) {
      priceGroups[k] = allGroups[k].filter(isValidPrice).map(function (r) { return r.price; });
    });
    var allPrices = {};
    Object.keys(allGroups).forEach(function (k) {
      allPrices[k] = allGroups[k].map(function (r) { return r.price; });
    });
    var rankAll = rankByMean(allPrices);
    var rankValid = rankByMean(priceGroups);

    var cities = Object.keys(allPrices).sort(function (a, b) { return rankAll[a] - rankAll[b]; });
    var changed = cities.filter(function (c) { return rankAll[c] !== rankValid[c]; });
    var parts = changed.map(function (c) {
      var moved = rankValid[c] < rankAll[c] ? 'up' : 'down';
      var steps = Math.abs(rankValid[c] - rankAll[c]);
      return c + ' moves ' + moved + ' ' + steps + (steps === 1 ? ' position' : ' positions') +
        ' (rank ' + rankAll[c] + ' to ' + rankValid[c] + ')';
    });
    var summary = changed.length === 0
      ? 'No city changes rank between the two rules.'
      : changed.length + ' cities change rank: ' + parts.join('; ') + '.';
    setAnswer('q3-answer',
      '<strong>' + summary + '</strong> Rank 1 is the highest mean. The chart draws one line per city; ' +
      'highlighted lines are the cities that change rank.');

    var datasets = cities.map(function (c) {
      var isChanged = changed.indexOf(c) >= 0;
      return {
        label: c,
        data: [rankAll[c], rankValid[c]],
        borderColor: isChanged ? ACCENT : QUIET,
        backgroundColor: isChanged ? ACCENT : QUIET,
        borderWidth: isChanged ? 3 : 1,
        pointRadius: isChanged ? 5 : 3,
        tension: 0
      };
    });
    destroyChart('q3-chart');
    new Chart(document.getElementById('q3-chart'), {
      type: 'line',
      data: { labels: ['All rows', 'Valid price only'], datasets: datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: { display: true, text: 'City rank by mean sale price, two rules', color: txt(), font: { size: 15 } },
          tooltip: {
            callbacks: {
              label: function (ctx) { return ctx.dataset.label + ': rank ' + ctx.parsed.y; }
            }
          }
        },
        scales: {
          y: {
            reverse: true,
            min: 1,
            max: cities.length,
            title: { display: true, text: 'Rank (1 = highest mean)', color: txt() },
            ticks: { color: txt(), stepSize: 1 },
            grid: { color: grid() }
          },
          x: { ticks: { color: txt() }, grid: { color: grid() } }
        }
      }
    });
  }

  function runQ4(rows) {
    var valid = rows.filter(function (r) { return isValidPrice(r) && yearOf(r) !== null; });
    var groups = groupBy(valid, function (r) { return r.university; });
    var campuses = Object.keys(groups).sort();
    var results = [];
    campuses.forEach(function (u) {
      var p24 = groups[u].filter(function (r) { return yearOf(r) === '2024'; }).map(function (r) { return r.price; });
      var p25 = groups[u].filter(function (r) { return yearOf(r) === '2025'; }).map(function (r) { return r.price; });
      if (p24.length === 0 || p25.length === 0) { return; }
      var m24 = median(p24);
      var m25 = median(p25);
      results.push({ name: u, value: (m25 - m24) / m24 * 100, m24: m24, m25: m25 });
    });
    var top = extreme(results, 'max');
    var decreases = results.filter(function (r) { return r.value < 0; }).map(function (r) { return r.name; });
    var topCampus = results.filter(function (r) { return r.value === top.value; })[0];
    var decText = decreases.length === 0
      ? 'No campus area had a decrease.'
      : 'Campus areas with a decrease: ' + joinNames(decreases) + '.';

    setAnswer('q4-answer',
      '<strong>' + joinNames(top.names) + '</strong> had the largest increase in median sale price from 2024 to 2025, ' +
      'at ' + fmtPct(top.value) + ' (' + fmtMoney(topCampus.m24) + ' to ' + fmtMoney(topCampus.m25) + '). ' + decText);

    var labels = results.map(function (r) { return r.name; });
    barChart('q4-chart', labels, [
      { label: '2024 median', data: results.map(function (r) { return r.m24; }), backgroundColor: QUIET },
      { label: '2025 median', data: results.map(function (r) { return r.m25; }), backgroundColor: BLUE }
    ], {
      title: 'Median sale price by campus area, 2024 vs 2025',
      valueLabel: 'Median sale price (USD)',
      categoryLabel: 'Campus area',
      valueFormat: fmtMoney
    });
  }

  function runQ5(rows) {
    var valid = rows.filter(function (r) { return isValidPrice(r) && daysOnMarket(r) !== null; });
    var groups = groupBy(valid, function (r) { return r.university; });
    var items = Object.keys(groups).map(function (u) {
      return { name: u, value: median(groups[u].map(daysOnMarket)), n: groups[u].length };
    });
    var sorted = sortByValue(items, true);
    var slow = extreme(items, 'max');
    var fast = extreme(items, 'min');

    setAnswer('q5-answer',
      '<strong>' + joinNames(slow.names) + '</strong> ' + pick(slow.names, 'is', 'are') +
      ' the slowest campus ' + pick(slow.names, 'area', 'areas') + ', with a median of ' +
      fmtNum(slow.value) + ' days on market. <strong>' + joinNames(fast.names) +
      '</strong> ' + pick(fast.names, 'is', 'are') + ' the fastest, with a median of ' + fmtNum(fast.value) +
      ' days. Days on market counts from list date to contract date, and rows with a blank date are left out.');

    var labels = sorted.map(function (i) { return i.name; });
    barChart('q5-chart', labels, [{
      label: 'Median days on market',
      data: sorted.map(function (i) { return i.value; }),
      backgroundColor: labels.map(function (l) {
        return slow.names.indexOf(l) >= 0 || fast.names.indexOf(l) >= 0 ? ACCENT : QUIET;
      })
    }], {
      title: 'Median days on market by campus area',
      valueLabel: 'Median days on market',
      categoryLabel: 'Campus area',
      valueFormat: function (v) { return fmtNum(v); }
    });
  }

  function runQ6(rows) {
    var valid = rows.filter(function (r) {
      return isValidPrice(r) && r.tax !== null && r.tax > 0 && r.tax < 0.1 * r.price;
    });
    var groups = groupBy(valid, function (r) { return r.university; });
    var items = Object.keys(groups).map(function (u) {
      var taxTotal = 0;
      var priceTotal = 0;
      groups[u].forEach(function (r) { taxTotal += r.tax; priceTotal += r.price; });
      return { name: u, value: taxTotal / priceTotal * 100 };
    });
    var sorted = sortByValue(items, true);
    var high = extreme(items, 'max');
    var low = extreme(items, 'min');

    setAnswer('q6-answer',
      '<strong>' + joinNames(high.names) + '</strong> ' + pick(high.names, 'has', 'have') +
      ' the highest tax burden, at ' + fmtPct(high.value) +
      ' of total sale price. <strong>' + joinNames(low.names) + '</strong> ' + pick(low.names, 'has', 'have') +
      ' the lowest, at ' + fmtPct(low.value) +
      '. The burden is total annual tax divided by total sale price for each campus area.');

    var labels = sorted.map(function (i) { return i.name; });
    barChart('q6-chart', labels, [{
      label: 'Tax as % of sale price',
      data: sorted.map(function (i) { return i.value; }),
      backgroundColor: labels.map(function (l) {
        return high.names.indexOf(l) >= 0 || low.names.indexOf(l) >= 0 ? ACCENT : QUIET;
      })
    }], {
      title: 'Annual property tax as % of sale price, by campus area',
      valueLabel: 'Tax as % of total sale price',
      categoryLabel: 'Campus area',
      valueFormat: function (v) { return fmtPct(v); }
    });
  }

  // ---------- Start ----------

  var loadedRows = null;

  // Draws Q1 to Q6. Runs again when the theme changes, so chart colors match.
  function renderAll(rows) {
    setChartDefaults();
    runQ1(rows);
    runQ2(rows);
    runQ3(rows);
    runQ4(rows);
    runQ5(rows);
    runQ6(rows);
  }

  function showError(message) {
    var status = document.getElementById('status');
    status.textContent = message;
    status.className = 'status error';
  }

  function start() {
    if (typeof Chart === 'undefined') {
      showError('The chart library did not load. Refresh the page to try again.');
      return;
    }
    fetch(DATA_URL)
      .then(function (res) {
        if (!res.ok) { throw new Error('Could not load the data file (' + res.status + ').'); }
        return res.text();
      })
      .then(function (text) {
        var rows = parseCSV(text).map(toRecord);
        loadedRows = rows;
        renderAll(rows);
        var status = document.getElementById('status');
        status.textContent = '';
        status.className = 'status';
        // Lets interactive.js (Q7 to Q10) start once the rows are ready.
        document.dispatchEvent(new CustomEvent('sales-data-ready', { detail: rows }));
      })
      .catch(function (err) {
        showError('Something went wrong while loading the data: ' + err.message);
      });
  }

  // Shared with js/interactive.js, so both files use the same rules and formats.
  window.CampusSales = {
    MIN_PRICE: MIN_PRICE,
    MAX_PRICE: MAX_PRICE,
    ACCENT: ACCENT,
    QUIET: QUIET,
    isValidPrice: isValidPrice,
    daysOnMarket: daysOnMarket,
    yearOf: yearOf,
    median: median,
    mean: mean,
    groupBy: groupBy,
    extreme: extreme,
    joinNames: joinNames,
    pick: pick,
    fmtMoney: fmtMoney,
    fmtPct: fmtPct,
    fmtNum: fmtNum,
    barChart: barChart
  };

  document.addEventListener('theme-changed', function () {
    if (loadedRows) { renderAll(loadedRows); }
  });

  document.addEventListener('DOMContentLoaded', start);
})();
