// Round 3: map of the cities. Each city sits at the median latitude and longitude of its sales.
// Clicking a city sets the City filter. The map follows the Explore filters.
(function () {
  'use strict';

  var S = window.CampusSales;
  var markers = {};
  var map = null;

  function el(id) { return document.getElementById(id); }

  function setNote(text) {
    el('map-note').textContent = text;
  }

  function cityCentres(rows) {
    var groups = S.groupBy(rows.filter(function (r) { return r.lat !== null && r.lon !== null; }),
      function (r) { return r.city; });
    return Object.keys(groups).map(function (name) {
      var list = groups[name];
      return {
        name: name,
        lat: S.median(list.map(function (r) { return r.lat; })),
        lon: S.median(list.map(function (r) { return r.lon; })),
        total: list.length
      };
    });
  }

  function selectCity(name) {
    var select = el('f-city');
    select.value = name;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function build(rows) {
    if (typeof L === 'undefined') {
      setNote('The map could not load. It needs an internet connection. The filters still work.');
      return;
    }
    var centres = cityCentres(rows);
    var maxTotal = Math.max.apply(null, centres.map(function (c) { return c.total; }));

    map = L.map('city-map', { scrollWheelZoom: false }).setView([40, -92], 4);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    centres.forEach(function (c) {
      var radius = 6 + 10 * Math.sqrt(c.total / maxTotal);
      var marker = L.circleMarker([c.lat, c.lon], {
        radius: radius,
        color: S.QUIET,
        fillColor: S.QUIET,
        fillOpacity: 0.7,
        weight: 2
      }).addTo(map);
      marker.bindTooltip(c.name);
      marker.on('click', function () { selectCity(c.name); });
      markers[c.name] = marker;
    });
    setNote('Click a city to filter the sales below. Choose "All cities" in the City filter to clear it.');
  }

  // Colors the markers: the selected city in the accent color, cities with matching sales in the quiet color.
  function update(matched) {
    if (!map) { return; }
    var counts = {};
    matched.forEach(function (r) { counts[r.city] = (counts[r.city] || 0) + 1; });
    var selected = el('f-city').value;
    Object.keys(markers).forEach(function (name) {
      var n = counts[name] || 0;
      var isSelected = name === selected;
      markers[name].setStyle({
        color: isSelected ? S.ACCENT : S.QUIET,
        fillColor: isSelected ? S.ACCENT : S.QUIET,
        fillOpacity: n > 0 ? 0.75 : 0.15
      });
      markers[name].setTooltipContent(name + ': ' + n.toLocaleString('en-US') + ' matching sales');
    });
  }

  document.addEventListener('sales-data-ready', function (event) {
    build(event.detail);
  });

  document.addEventListener('explore-updated', function (event) {
    update(event.detail);
  });
})();
