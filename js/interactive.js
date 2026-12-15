// Round 2: Q7 to Q10. Each answer and chart is recomputed from the sales rows
// whenever a visitor changes an input. Helpers come from js/analysis.js (window.CampusSales).
(function () {
  'use strict';

  var S = window.CampusSales;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December'];
  var BIN_WIDTH = 0.5; // miles, for the Q10 histogram
  var rows = [];

  // ---------- Input helpers ----------

  function readNumber(id) {
    var text = document.getElementById(id).value;
    if (text === '') { return null; }
    var n = Number(text);
    return isNaN(n) ? null : n;
  }

  function readText(id) {
    return document.getElementById(id).value;
  }

  function fillSelect(id, options, selected) {
    var select = document.getElementById(id);
    select.innerHTML = '';
    options.forEach(function (value) {
      var opt = document.createElement('option');
      opt.value = value;
      opt.textContent = value;
      if (value === selected) { opt.selected = true; }
      select.appendChild(opt);
    });
  }

  // ---------- Output helpers ----------

  function setAnswer(id, html) {
    document.getElementById(id).innerHTML = html;
  }

  // Draws a bar chart, replacing any chart already on the canvas.
  function draw(canvasId, labels, datasets, options) {
    var old = Chart.getChart(document.getElementById(canvasId));
    if (old) { old.destroy(); }
    return S.barChart(canvasId, labels, datasets, options);
  }

  function renderTable(id, headers, body) {
    var table = document.getElementById(id);
    table.innerHTML = '';
    if (body.length === 0) { return; }
    var thead = document.createElement('thead');
    var headRow = document.createElement('tr');
    headers.forEach(function (h) {
      var th = document.createElement('th');
      th.textContent = h;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    var tbody = document.createElement('tbody');
    body.forEach(function (cells) {
      var tr = document.createElement('tr');
      cells.forEach(function (cell) {
        var td = document.createElement('td');
        td.textContent = cell;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  function groupMedians(items, valueOf) {
    var groups = S.groupBy(items, function (r) { return r.city; });
    return Object.keys(groups).map(function (k) {
      var values = groups[k].map(valueOf).filter(function (v) { return v !== null; });
      return { name: k, value: S.median(values), n: values.length };
    }).filter(function (i) { return i.n > 0; });
  }

  // ---------- Q7: lowest median price for a bedroom count ----------

  function runQ7() {
    var beds = readNumber('q7-beds');
    if (beds === null || beds < 0 || Math.floor(beds) !== beds) {
      setAnswer('q7-answer', 'Enter a whole number of bedrooms to see the answer.');
      draw('q7-chart', [], [], { title: '', valueLabel: '', categoryLabel: '' });
      renderTable('q7-table', [], []);
      return;
    }
    var matched = rows.filter(function (r) { return S.isValidPrice(r) && r.beds === beds; });
    var items = groupMedians(matched, function (r) { return r.price; });
    if (items.length === 0) {
      setAnswer('q7-answer', 'No sales with ' + beds + ' bedrooms in the ' + S.fmtMoney(S.MIN_PRICE) +
        ' to ' + S.fmtMoney(S.MAX_PRICE) + ' range. Try another number of bedrooms.');
      draw('q7-chart', [], [], { title: '', valueLabel: '', categoryLabel: '' });
      renderTable('q7-table', [], []);
      return;
    }
    var sorted = items.slice().sort(function (a, b) { return a.value - b.value; });
    var low = S.extreme(items, 'min');
    var lowCity = items.filter(function (i) { return i.value === low.value; })[0];

    setAnswer('q7-answer',
      '<strong>' + S.joinNames(low.names) + '</strong> ' + S.pick(low.names, 'has', 'have') +
      ' the lowest median sale price among ' + beds + '-bedroom homes, at ' + S.fmtMoney(low.value) +
      ' (' + lowCity.n + ' sales). The table and chart show every city.');

    draw('q7-chart', sorted.map(function (i) { return i.name; }), [{
      label: 'Median sale price',
      data: sorted.map(function (i) { return i.value; }),
      backgroundColor: sorted.map(function (i) { return low.names.indexOf(i.name) >= 0 ? S.ACCENT : S.QUIET; })
    }], {
      title: 'Median sale price by city, ' + beds + ' bedrooms',
      valueLabel: 'Median sale price (USD)',
      categoryLabel: 'City',
      valueFormat: S.fmtMoney
    });

    renderTable('q7-table', ['City', 'Median sale price', 'Sales'], sorted.map(function (i) {
      return [i.name, S.fmtMoney(i.value), String(i.n)];
    }));
  }

  // ---------- Q8: shortest median days on market in a price range ----------

  function runQ8() {
    var lo = readNumber('q8-min');
    var hi = readNumber('q8-max');
    // Limits are clipped to the price scope, and both ends are included.
    var low = lo === null ? S.MIN_PRICE : Math.max(lo, S.MIN_PRICE);
    var high = hi === null ? S.MAX_PRICE : Math.min(hi, S.MAX_PRICE);
    if (low > high) {
      setAnswer('q8-answer', 'The minimum price must be no more than the maximum. Prices are limited to ' +
        S.fmtMoney(S.MIN_PRICE) + ' to ' + S.fmtMoney(S.MAX_PRICE) + '.');
      draw('q8-chart', [], [], { title: '', valueLabel: '', categoryLabel: '' });
      renderTable('q8-table', [], []);
      return;
    }
    var matched = rows.filter(function (r) {
      return r.price !== null && r.price >= low && r.price <= high && S.daysOnMarket(r) !== null;
    });
    var items = groupMedians(matched, S.daysOnMarket);
    if (items.length === 0) {
      setAnswer('q8-answer', 'No sales in the ' + S.fmtMoney(low) + ' to ' + S.fmtMoney(high) +
        ' range have both a list and a contract date. Try a wider range.');
      draw('q8-chart', [], [], { title: '', valueLabel: '', categoryLabel: '' });
      renderTable('q8-table', [], []);
      return;
    }
    var sorted = items.slice().sort(function (a, b) { return a.value - b.value; });
    var short = S.extreme(items, 'min');

    setAnswer('q8-answer',
      '<strong>' + S.joinNames(short.names) + '</strong> ' + S.pick(short.names, 'has', 'have') +
      ' the shortest median days on market for sales from ' + S.fmtMoney(low) + ' to ' + S.fmtMoney(high) +
      ', at ' + S.fmtNum(short.value) + ' days. Sales with a blank list or contract date are left out.');

    draw('q8-chart', sorted.map(function (i) { return i.name; }), [{
      label: 'Median days on market',
      data: sorted.map(function (i) { return i.value; }),
      backgroundColor: sorted.map(function (i) { return short.names.indexOf(i.name) >= 0 ? S.ACCENT : S.QUIET; })
    }], {
      title: 'Median days on market by city',
      valueLabel: 'Median days on market',
      categoryLabel: 'City',
      valueFormat: S.fmtNum
    });

    renderTable('q8-table', ['City', 'Median days on market', 'Sales used'], sorted.map(function (i) {
      return [i.name, S.fmtNum(i.value), String(i.n)];
    }));
  }

  // ---------- Q9: monthly sales for a city and year ----------

  function runQ9() {
    var city = readText('q9-city');
    var year = readText('q9-year');
    // Uses all rows with a sale date, as the question asks (no price rule).
    var counts = [];
    for (var m = 0; m < 12; m++) { counts.push(0); }
    var total = 0;
    rows.forEach(function (r) {
      if (r.city !== city || !r.saleDate || S.yearOf(r) !== year) { return; }
      var month = parseInt(r.saleDate.slice(5, 7), 10);
      if (month >= 1 && month <= 12) { counts[month - 1]++; total++; }
    });

    if (total === 0) {
      setAnswer('q9-answer', 'No sales in ' + city + ' in ' + year + '. Try another city or year.');
      draw('q9-chart', [], [], { title: '', valueLabel: '', categoryLabel: '' });
      return;
    }
    var monthItems = counts.map(function (c, idx) { return { name: MONTHS[idx], value: c }; });
    var most = S.extreme(monthItems, 'max');

    setAnswer('q9-answer',
      '<strong>' + S.joinNames(most.names) + '</strong> ' + S.pick(most.names, 'has', 'have') +
      ' the most sales in ' + city + ' in ' + year + ': ' + most.value + ' of ' + total + ' sales.');

    draw('q9-chart', MONTHS.map(function (m) { return m.slice(0, 3); }), [{
      label: 'Sales',
      data: counts,
      backgroundColor: monthItems.map(function (i) { return most.names.indexOf(i.name) >= 0 ? S.ACCENT : S.QUIET; })
    }], {
      title: 'Sales by month, ' + city + ', ' + year,
      valueLabel: 'Number of sales',
      categoryLabel: 'Month',
      horizontal: false,
      valueFormat: function (v) { return String(Math.round(v)); }
    });
  }

  // ---------- Q10: median distance to campus for a campus, budget and bedrooms ----------

  function runQ10() {
    var campus = readText('q10-campus');
    var budget = readNumber('q10-budget');
    var bedsMin = readNumber('q10-beds');
    if (budget === null || bedsMin === null) {
      setAnswer('q10-answer', 'Enter a maximum budget and a minimum number of bedrooms.');
      draw('q10-chart', [], [], { title: '', valueLabel: '', categoryLabel: '' });
      return;
    }
    // The price scope still applies, so the budget is capped at the top of the range.
    var cap = Math.min(budget, S.MAX_PRICE);
    var matched = rows.filter(function (r) {
      return r.university === campus && r.price !== null && r.price >= S.MIN_PRICE && r.price <= cap &&
        r.beds !== null && r.beds >= bedsMin && r.miles !== null;
    });
    if (matched.length === 0) {
      setAnswer('q10-answer', 'No sales near ' + campus + ' match a budget of up to ' + S.fmtMoney(cap) +
        ' with at least ' + bedsMin + ' bedrooms. Try a higher budget or fewer bedrooms.');
      draw('q10-chart', [], [], { title: '', valueLabel: '', categoryLabel: '' });
      return;
    }
    var miles = matched.map(function (r) { return r.miles; });
    var med = S.median(miles);

    setAnswer('q10-answer',
      'For ' + campus + ', sales up to ' + S.fmtMoney(cap) + ' with at least ' + bedsMin +
      ' bedrooms: the median distance to campus is <strong>' + S.fmtNum(med) + ' miles</strong>, across ' +
      matched.length + ' sales. Distance is straight-line miles.');

    // Histogram of distances in half-mile bins; the bin holding the median is highlighted.
    var maxMiles = Math.max.apply(null, miles);
    var binCount = Math.max(1, Math.ceil(maxMiles / BIN_WIDTH));
    var bins = [];
    for (var b = 0; b < binCount; b++) { bins.push(0); }
    miles.forEach(function (m) {
      var idx = Math.min(Math.floor(m / BIN_WIDTH), binCount - 1);
      bins[idx]++;
    });
    var medianBin = Math.min(Math.floor(med / BIN_WIDTH), binCount - 1);
    var labels = bins.map(function (_, idx) {
      return (idx * BIN_WIDTH).toFixed(1) + '–' + ((idx + 1) * BIN_WIDTH).toFixed(1);
    });

    draw('q10-chart', labels, [{
      label: 'Sales',
      data: bins,
      backgroundColor: bins.map(function (_, idx) { return idx === medianBin ? S.ACCENT : S.QUIET; })
    }], {
      title: 'Distance to campus, sales that match (median bin highlighted)',
      valueLabel: 'Number of sales',
      categoryLabel: 'Miles to campus (half-mile bins)',
      horizontal: false,
      valueFormat: function (v) { return String(Math.round(v)); }
    });
  }

  // ---------- Setup ----------

  // Each question runs on its own, so a problem in one does not stop the others.
  function runAll() {
    [runQ7, runQ8, runQ9, runQ10].forEach(function (run) {
      try {
        run();
      } catch (err) {
        console.error(err);
      }
    });
  }

  function setup(allRows) {
    rows = allRows;

    var cities = Object.keys(S.groupBy(rows, function (r) { return r.city; })).sort();
    var years = Object.keys(S.groupBy(rows.filter(function (r) { return r.saleDate; }),
      function (r) { return S.yearOf(r); })).sort().reverse();
    var campuses = Object.keys(S.groupBy(rows, function (r) { return r.university; })).sort();

    fillSelect('q9-city', cities, 'Champaign, IL');
    fillSelect('q9-year', years, years[0]);
    fillSelect('q10-campus', campuses, 'University of Illinois Urbana-Champaign');

    ['q7-beds', 'q8-min', 'q8-max', 'q9-city', 'q9-year', 'q10-campus', 'q10-budget', 'q10-beds'].forEach(function (id) {
      var el = document.getElementById(id);
      el.addEventListener('input', runAll);
      el.addEventListener('change', runAll);
    });

    runAll();
  }

  document.addEventListener('sales-data-ready', function (event) {
    setup(event.detail);
  });

  // Redraws Q7 to Q10 so their chart colors match the theme.
  document.addEventListener('theme-changed', function () {
    if (rows.length > 0) { runAll(); }
  });
})();
