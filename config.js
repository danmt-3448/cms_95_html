"use strict";

// [FIX] Use var + string concat instead of const + template literal for Android 8.1 WebView compatibility
var FEED_KEY = "IMMEDIATE_CMS";
var API_ID = "4561";
var API_URL =
  "https://d1ckvu9hfp4xkp.cloudfront.net/advertisement/content/" +
  API_ID +
  "/manifest.json";
var USERNAME = "freakout-user-dev";
var PASSWORD = "fXgLbH0l2cAy9651";

var DEFAULT_TEXT = "準備中";
var DEFAULT_IMAGE = "./images/ImagePreviewDefault.png";

var IMAGE_REQUEST_TIMEOUT_MS = 8000;
