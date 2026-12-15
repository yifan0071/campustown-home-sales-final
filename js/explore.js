// Round 3: the Explore section. Applies the filters from js/filters.js to the sales rows,
// shows the key numbers, and tells the table and map which sales match (explore-updated).
// Q1 to Q6 always use all sales, so they are not affected.
(function () {
  'use strict';

  var S = window.CampusSales;
  var F = window.CampusFilters;
  var rows = [];
  var areaBounds = { min: 0, max: 0 };

  function el(id) { return document.getElementById(id); }

  function fill(id, items) {
    var select = el(id);
    select.innerHTML = '';
    items.forEach(function (item) {
      var opt = document.createElement('option');
      opt.value = item.value;
      opt.textContent = item.label;
      select.appendChild(opt);
    });
  }

  function bedsMatch(r, value) {
    if (value === 'any') { return true; }
    if (value === '6+') { return r.beds !== null && r.beds >= 6; }
    return r.beds === Number(value);
  }

  function basementMatch(r, value) {
    if (value === 'any') { return true; }
    if (value === 'yes') { return r.basement === 1; }
    if (value === 'no') { return r.basement === 0; }
    return r.basement === null; // unknown: the source left the field blank
  }

  // The living-area filter only applies once the range is narrower than the full data range.
  function areaFilterOn(f) {
    return Number(f.areaMin) > areaBounds.min || Number(f.areaMax) < areaBounds.max;
  }

  function matches(r, f, priceLow, priceHigh) {
    if (!S.isValidPrice(r)) { return false; }
    if (r.price < priceLow || r.price > priceHigh) { return false; }
    if (f.campus !== 'all' && r.university !== f.campus) { return false; }
    if (f.city !== 'all' && r.city !== f.city) { return false; }
    if (f.year !== 'all' && S.yearOf(r) !== f.year) { return false; }
    if (!bedsMatch(r, f.beds)) { return false; }
    if (!basementMatch(r, f.basement)) { return false; }
    if (areaFilterOn(f)) {
      if (r.area === null || r.area <= 0) { return false; }
      if (r.area < Number(f.areaMin) || r.area > Number(f.areaMax)) { return false; }
    }
    return true;
  }

  function setMessage(text, isError) {
    var msg = el('explore-message');
    msg.textContent = text;
    msg.className = isError ? 'answer error' : 'answer';
  }

  function showNoResults(message) {
    el('k-median').textContent = '—';
    el('k-count').textContent = '0';
    setMessage(message, true);
    document.dispatchEvent(new CustomEvent('explore-updated', { detail: [] }));
  }

  function render() {
    var f = F.read();
    // A blank area limit means "no limit", so it uses the data range.
    if (f.areaMin === '') { f.areaMin = String(areaBounds.min); }
    if (f.areaMax === '') { f.areaMax = String(areaBounds.max); }
    F.saveToURL(f);

    // Price limits are clipped to the price scope, and both ends are included.
    var priceLow = f.priceMin === '' ? S.MIN_PRICE : Math.max(Number(f.priceMin), S.MIN_PRICE);
    var priceHigh = f.priceMax === '' ? S.MAX_PRICE : Math.min(Number(f.priceMax), S.MAX_PRICE);

    if (priceLow > priceHigh) {
      showNoResults('The minimum price must be no more than the maximum. Prices are limited to ' +
        S.fmtMoney(S.MIN_PRICE) + ' to ' + S.fmtMoney(S.MAX_PRICE) + '.');
      return;
    }
    if (Number(f.areaMin) > Number(f.areaMax)) {
      showNoResults('The minimum living area must be no more than the maximum.');
      return;
    }

    var matched = rows.filter(function (r) { return matches(r, f, priceLow, priceHigh); });
    if (matched.length === 0) {
      showNoResults('No sales match these filters. Try a wider range, or set a filter back to "Any".');
      return;
    }

    el('k-median').textContent = S.fmtMoney(S.median(matched.map(function (r) { return r.price; })));
    el('k-count').textContent = matched.length.toLocaleString('en-US');
    setMessage('Showing ' + matched.length.toLocaleString('en-US') + ' sales that match your filters.', false);
    document.dispatchEvent(new CustomEvent('explore-updated', { detail: matched }));
  }

  function populate() {
    var campuses = Object.keys(S.groupBy(rows, function (r) { return r.university; })).sort();
    var cities = Object.keys(S.groupBy(rows, function (r) { return r.city; })).sort();
    var years = Object.keys(S.groupBy(rows.filter(function (r) { return r.saleDate; }),
      function (r) { return S.yearOf(r); })).sort().reverse();

    fill('f-campus', [{ value: 'all', label: 'All campus areas' }].concat(campuses.map(function (c) {
      return { value: c, label: c };
    })));
    fill('f-city', [{ value: 'all', label: 'All cities' }].concat(cities.map(function (c) {
      return { value: c, label: c };
    })));
    fill('f-year', [{ value: 'all', label: 'All years' }].concat(years.map(function (y) {
      return { value: y, label: y };
    })));

    // Living-area bounds come from the data, ignoring 0 and blank values.
    var areas = rows.map(function (r) { return r.area; }).filter(function (a) { return a !== null && a > 0; });
    areaBounds.min = Math.floor(Math.min.apply(null, areas));
    areaBounds.max = Math.ceil(Math.max.apply(null, areas));
    F.setAreaBounds(areaBounds.min, areaBounds.max);
    F.setDefault('areaMin', String(areaBounds.min));
    F.setDefault('areaMax', String(areaBounds.max));
    F.setDefaults();
    F.syncRanges();
  }

  function bind() {
    var controls = ['f-campus', 'f-city', 'f-year', 'f-beds', 'f-basement', 'f-price-min', 'f-price-max'];
    controls.forEach(function (id) {
      el(id).addEventListener('input', render);
      el(id).addEventListener('change', render);
    });
    F.link('f-area-min', 'f-area-min-slider', render);
    F.link('f-area-max', 'f-area-max-slider', render);

    el('f-reset').addEventListener('click', function () {
      F.setDefaults();
      F.syncRanges();
      render();
    });
    el('filters').addEventListener('submit', function (e) { e.preventDefault(); });
  }

  document.addEventListener('sales-data-ready', function (event) {
    rows = event.detail;
    populate();
    F.loadFromURL();
    bind();
    render();
  });
})();
