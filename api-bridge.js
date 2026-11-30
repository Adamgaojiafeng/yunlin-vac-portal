(function () {
  if (window.google && window.google.script && window.google.script.url) return;
  var BUILTIN_GAS_EXEC_URL = "https://script.google.com/macros/s/AKfycbxwdHIAVg4i94VGv2kzGg0ucF8imNygHHe0YGg6SrpU7D4FBBH3_bND7FeQS5zkdNIg/exec";
  function getGasUrl() {
    var cfg = window.YUNLIN_CONFIG || window.PORTAL_CONFIG || window.APP_CONFIG || window.GAS_CONFIG || window.CONFIG || {};
    var fromCfg = cfg.GAS_EXEC_URL || cfg.GAS_API_URL || cfg.GAS_URL || cfg.WEB_APP_URL || cfg.gasUrl || cfg.apiUrl || cfg.execUrl || "";
    if (fromCfg) return String(fromCfg).trim();
    if (typeof GAS_EXEC_URL !== "undefined" && GAS_EXEC_URL) return String(GAS_EXEC_URL).trim();
    if (window.GAS_EXEC_URL) return String(window.GAS_EXEC_URL).trim();
    try {
      var saved = localStorage.getItem("YUNLIN_GAS_EXEC_URL") || "";
      if (saved) return saved.trim();
    } catch (e) {}
    return BUILTIN_GAS_EXEC_URL || "";
  }
  function createRunner(state) {
    return new Proxy({}, {
      get: function (_target, prop) {
        if (prop === "withSuccessHandler") {
          return function (fn) { return createRunner({ onSuccess: fn, onFailure: state.onFailure }); };
        }
        if (prop === "withFailureHandler") {
          return function (fn) { return createRunner({ onSuccess: state.onSuccess, onFailure: fn }); };
        }
        return function () {
          var args = Array.prototype.slice.call(arguments);
          var url = getGasUrl();
          if (!url) {
            if (state.onFailure) state.onFailure(new Error("尚未於 config.js 設定 GAS_EXEC_URL"));
            return;
          }
          fetch(url, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ webApi: true, fn: String(prop), args: args })
          })
            .then(function (r) { return r.json(); })
            .then(function (data) {
              if (data && data.__gasError) {
                if (state.onFailure) state.onFailure(new Error(data.__gasError));
              } else if (state.onSuccess) {
                state.onSuccess(data);
              }
            })
            .catch(function (err) {
              if (state.onFailure) state.onFailure(err);
            });
        };
      }
    });
  }
  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = createRunner({ onSuccess: null, onFailure: null });
})();
