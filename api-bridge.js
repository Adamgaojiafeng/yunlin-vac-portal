(function () {
  if (window.google && window.google.script && window.google.script.run) return;
  function getGasUrl() {
    return (window.YUNLIN_CONFIG && window.YUNLIN_CONFIG.GAS_EXEC_URL) || "";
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
