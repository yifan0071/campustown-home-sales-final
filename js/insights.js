// Round 5: P1 of the Insights section. Shows how blank list dates change days on market.
// Every number is computed here from the sales rows (valid price only, as in Q1 to Q6).
(function () {
  'use strict';

  var S = window.CampusSales;

  function el(id) { return document.getElementById(id); }

  function daysBetween(r) {
    return (Date.parse(r.contractDate) - Date.parse(r.listDate)) / 86400000;
  }

  function hasBothDates(r) {
    return !!(r.listDate && r.contractDate) && !isNaN(daysBetween(r));
  }

  function run(rows) {
    var valid = rows.filter(S.isValidPrice);
    var groups = S.groupBy(valid, function (r) { return r.city; });

    var cities = Object.keys(groups).map(function (name) {
      var list = groups[name];
      var withDates = list.filter(hasBothDates);
      var missing = list.length - withDates.length;
      return {
        name: name,
        sales: list.length,
        missingShare: missing / list.length * 100,
        medianExcluded: S.median(withDates.map(daysBetween)),
        // The mistake this table shows: blank dates counted as 0 days.
        medianAsZero: S.median(list.map(function (r) { return hasBothDates(r) ? daysBetween(r) : 0; }))
      };
    });

    // Overall share of sales with a missing date, across all valid-price sales.
    var totalMissing = valid.filter(function (r) { return !hasBothDates(r); }).length;
    el('p1-overall').textContent = (totalMissing / valid.length * 100).toFixed(1) + '%';

    // The city with the most missing dates.
    var worst = cities.slice().sort(function (a, b) { return b.missingShare - a.missingShare; })[0];
    el('p1-worst-name').textContent = worst.name;
    el('p1-worst-share').textContent = worst.missingShare.toFixed(1) + '%';
    el('p1-worst-excluded').textContent = S.fmtNum(worst.medianExcluded);
    el('p1-worst-zero').textContent = S.fmtNum(worst.medianAsZero);

    // The largest drop among cities with at least 1,000 sales, so one small city does not dominate.
    var big = cities.filter(function (c) { return c.sales >= 1000; });
    var drop = big.slice().sort(function (a, b) {
      return (b.medianExcluded - b.medianAsZero) - (a.medianExcluded - a.medianAsZero);
    })[0];
    el('p1-drop-name').textContent = drop.name;
    el('p1-drop-excluded').textContent = S.fmtNum(drop.medianExcluded);
    el('p1-drop-zero').textContent = S.fmtNum(drop.medianAsZero);

    // Table, sorted by share of missing dates.
    var sorted = cities.slice().sort(function (a, b) { return b.missingShare - a.missingShare; });
    var body = el('p1-body');
    body.innerHTML = '';
    sorted.forEach(function (c) {
      var tr = document.createElement('tr');
      [
        c.name,
        c.sales.toLocaleString('en-US'),
        c.missingShare.toFixed(1) + '%',
        S.fmtNum(c.medianExcluded),
        S.fmtNum(c.medianAsZero)
      ].forEach(function (text) {
        var td = document.createElement('td');
        td.textContent = text;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  }

  document.addEventListener('sales-data-ready', function (event) {
    run(event.detail);
  });
})();
