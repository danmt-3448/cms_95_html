"use strict";

var isTextReady = false;
var isImageReady = false;

document.addEventListener("DOMContentLoaded", function () {
  fetchContent();
  window.addEventListener("resize", fitText);
});

function fetchContent() {
  var authHeader = createBasicAuthHeader();

  if (!authHeader) {
    renderFallback();
    return;
  }

  requestJson(
    API_URL,
    authHeader,
    function (data) {
      var hasText = !!(data && data.text);
      var hasImage = !!(data && data.contentUrl);
      applyLayout(hasText, hasImage);
      renderText(data);
      renderImage(data, authHeader);
    },
    function () {
      renderFallback();
    },
  );
}

function createBasicAuthHeader() {
  try {
    return "Basic " + btoa(USERNAME + ":" + PASSWORD);
  } catch (error) {
    return null;
  }
}

function requestJson(url, authHeader, onSuccess, onFailure) {
  var xhr = new XMLHttpRequest();

  xhr.open("GET", url, true);
  xhr.setRequestHeader("Authorization", authHeader);

  xhr.onload = function () {
    var data;

    if (xhr.status < 200 || xhr.status >= 300) {
      onFailure();
      return;
    }

    try {
      data = JSON.parse(xhr.responseText);
    } catch (error) {
      onFailure();
      return;
    }

    onSuccess(data);
  };

  xhr.onerror = function () {
    onFailure();
  };

  xhr.send();
}

function requestImageAsDataUrl(url, authHeader, onSuccess, onFailure) {
  var xhr = new XMLHttpRequest();
  var reader;
  var completed = false;

  function completeWithFailure() {
    if (completed) {
      return;
    }

    completed = true;
    onFailure();
  }

  function completeWithSuccess(dataUrl) {
    if (completed) {
      return;
    }

    completed = true;
    onSuccess(dataUrl);
  }

  xhr.open("GET", url, true);
  xhr.setRequestHeader("Authorization", authHeader);
  xhr.responseType = "blob";
  xhr.timeout = IMAGE_REQUEST_TIMEOUT_MS;

  xhr.onload = function () {
    if (xhr.status < 200 || xhr.status >= 300) {
      completeWithFailure();
      return;
    }

    reader = new FileReader();
    reader.onload = function () {
      completeWithSuccess(reader.result);
    };
    reader.onerror = function () {
      completeWithFailure();
    };
    reader.readAsDataURL(xhr.response);
  };

  xhr.onerror = function () {
    completeWithFailure();
  };

  xhr.ontimeout = function () {
    completeWithFailure();
  };

  xhr.send();
}

function renderText(data) {
  var textEl = document.getElementById("text");

  if (!textEl || !(data && data.text)) {
    isTextReady = true;
    showContentIfReady();
    fitText();
    return;
  }

  textEl.innerHTML = String(data.text).replace(/\n/g, "<br>");
  fitText();
  isTextReady = true;
  showContentIfReady();
}

function renderImage(data, authHeader) {
  if (!data || !data.contentUrl) {
    isImageReady = true;
    showContentIfReady();
    return;
  }

  requestImageAsDataUrl(
    data.contentUrl,
    authHeader,
    function (dataUrl) {
      setImageSource(dataUrl);
    },
    function () {
      setDefaultImage();
    },
  );
}

function applyLayout(hasText, hasImage) {
  var imgWrap = document.getElementById("imgWrap");
  var textBox = document.querySelector(".text-box");

  if (!hasImage) {
    if (imgWrap) imgWrap.style.visibility = "hidden";
  }
  if (!hasText && hasImage) {
    if (textBox) textBox.style.visibility = "hidden";
  }
}

function renderFallback() {
  var textEl = document.getElementById("text");

  applyLayout(false, false);

  if (textEl) {
    textEl.innerHTML = DEFAULT_TEXT;
    fitText();
  }

  isTextReady = true;
  isImageReady = true;
  showContentIfReady();
}

function setDefaultImage() {
  setImageSource(DEFAULT_IMAGE);
}

function setImageSource(src) {
  var imgEl = document.getElementById("previewImg");

  if (!imgEl) {
    return;
  }

  imgEl.onload = function () {
    applyImageFit();
    isImageReady = true;
    showContentIfReady();
  };
  imgEl.onerror = function () {
    if (src === DEFAULT_IMAGE) {
      isImageReady = true;
      showContentIfReady();
      return;
    }

    imgEl.src = DEFAULT_IMAGE;
  };
  imgEl.src = src;
}

function applyImageFit() {
  var imgWrap = document.getElementById("imgWrap");
  var imgEl = document.getElementById("previewImg");
  var width;
  var height;

  if (!imgWrap || !imgEl) {
    return;
  }

  imgWrap.classList.remove("fit-width");
  imgWrap.classList.remove("fit-height");

  width = imgEl.naturalWidth || imgEl.width;
  height = imgEl.naturalHeight || imgEl.height;

  if (!width || !height) {
    return;
  }

  if (width >= height) {
    imgWrap.classList.add("fit-width");
  } else {
    imgWrap.classList.add("fit-height");
  }
}

function fitText() {
  var txt = document.querySelector(".text-box .txt");
  var box = document.querySelector(".text-box");
  var MAX_CHARS = 200;
  var MIN_FONT = 14;

  if (!txt || !box) {
    return;
  }

  var original = txt.innerHTML.trim();

  function enforceMaxChars() {
    original = original.replace(/\s+/g, " ").trim();

    var parts = original.split(/<br\s*\/?>/i);
    var total = 0;
    var result = [];

    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];

      if (total + part.length > MAX_CHARS) {
        result.push(part.slice(0, MAX_CHARS - total));
        break;
      }

      result.push(part);
      total += part.length;
    }

    txt.innerHTML = result.join("<br>");
  }

  function adjustFont() {
    var style = getComputedStyle(box);
    var padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    var padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    var availW = box.clientWidth - padX;
    var availH = box.clientHeight - padY;
    var lo = MIN_FONT;
    var hi = Math.floor(availH * 0.9);
    var best = lo;

    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      var fits;

      txt.style.fontSize = mid + "px";
      fits = txt.scrollWidth <= availW + 1 && txt.scrollHeight <= availH + 1;

      if (fits) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    txt.style.fontSize = best + "px";
  }

  function refresh() {
    enforceMaxChars();
    adjustFont();
  }

  window.refreshTextAutoFit = refresh;

  refresh();

  window.addEventListener("resize", function () {
    requestAnimationFrame(refresh);
  });

  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      requestAnimationFrame(refresh);
    }).observe(box);
  }
}

function showContentIfReady() {
  if (!isTextReady || !isImageReady) {
    return;
  }

  document.body.classList.add("is-ready");
}
