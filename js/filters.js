// Round 3: filter controls for the Explore section. Reads and writes the filter values,
// keeps number inputs and sliders in step, and saves the settings in the page address.
(function () {
  'use strict';

  // Control ids, keyed by filter name.
  var IDS = {
    campus: 'f-campus',
    city: 'f-city',
    year: 'f-year',
    beds: 'f-beds',
    basement: 'f-basement',
    priceMin: 'f-price-min',
    priceMax: 'f-price-max',
    areaMin: 'f-area-min',
    areaMax: 'f-area-max'
  };

  // Short names used in the page address.
  var URL_KEYS = {
    campus: 'campus',
    city: 'city',
    year: 'year',
    beds: 'beds',
    basement: 'basement',
    priceMin: 'price_min',
    priceMax: 'price_max',
    areaMin: 'area_min',
    areaMax: 'area_max'
  };

  // Default values. Area defaults are set once the data is loaded.
  var DEFAULTS = {
    campus: 'all',
    city: 'all',
    year: 'all',
    beds: 'any',
    basement: 'any',
    priceMin: '',
    priceMax: '',
    areaMin: '',
    areaMax: ''
  };

  function el(id) { return document.getElementById(id); }

  function read() {
    var values = {};
    Object.keys(IDS).forEach(function (key) { values[key] = el(IDS[key]).value; });
    return values;
  }

  function hasOption(select, value) {
    return Array.prototype.some.call(select.options, function (opt) { return opt.value === value; });
  }

  // Sets the controls from a values object. Unknown select values are ignored.
  function write(values) {
    Object.keys(values).forEach(function (key) {
      var control = el(IDS[key]);
      if (!control) { return; }
      if (control.tagName === 'SELECT' && !hasOption(control, values[key])) { return; }
      control.value = values[key];
    });
  }

  function setDefault(key, value) {
    DEFAULTS[key] = value;
  }

  function setDefaults() {
    Object.keys(DEFAULTS).forEach(function (key) {
      el(IDS[key]).value = DEFAULTS[key];
    });
  }

  // Writes the non-default settings into the address, without reloading the page.
  function saveToURL(values) {
    var params = new URLSearchParams();
    Object.keys(URL_KEYS).forEach(function (key) {
      if (values[key] !== DEFAULTS[key] && values[key] !== '') {
        params.set(URL_KEYS[key], values[key]);
      }
    });
    var query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? '?' + query : ''));
  }

  // Restores settings from the address, if any.
  function loadFromURL() {
    var params = new URLSearchParams(location.search);
    var values = {};
    Object.keys(URL_KEYS).forEach(function (key) {
      if (params.has(URL_KEYS[key])) { values[key] = params.get(URL_KEYS[key]); }
    });
    write(values);
    syncRanges();
  }

  // Keeps a number input and its slider showing the same value, in both directions.
  function link(numberId, sliderId, onChange) {
    var number = el(numberId);
    var slider = el(sliderId);
    number.addEventListener('input', function () {
      if (number.value !== '') { slider.value = number.value; }
      onChange();
    });
    slider.addEventListener('input', function () {
      number.value = slider.value;
      onChange();
    });
  }

  function syncRanges() {
    el('f-area-min-slider').value = el('f-area-min').value || el('f-area-min-slider').min;
    el('f-area-max-slider').value = el('f-area-max').value || el('f-area-max-slider').max;
  }

  // Sets the living-area slider limits from the data.
  function setAreaBounds(min, max) {
    ['f-area-min-slider', 'f-area-max-slider'].forEach(function (id) {
      el(id).min = min;
      el(id).max = max;
      el(id).step = 50;
    });
  }

  window.CampusFilters = {
    read: read,
    write: write,
    setDefault: setDefault,
    setDefaults: setDefaults,
    saveToURL: saveToURL,
    loadFromURL: loadFromURL,
    link: link,
    syncRanges: syncRanges,
    setAreaBounds: setAreaBounds,
    DEFAULTS: DEFAULTS
  };
})();
