/**
 * HXMnoAD v1.0.0 | Quantumult X
 * Host: www.mxs11.cc
 * Adapted from ios151/Rewrite/mxshm.js
 * https://github.com/ios151/Rewrite/blob/main/mxshm.js
 */

const original = $response.body;

if (typeof original !== 'string' || !original) {
  $done({});
} else {
  let body = original;

  // 详情页广告：限制匹配范围在同一个 script 块内
  body = body.replace(/<script>!function\(\)\{(?:(?!<\/script>)[\s\S])*?substr\(22\)\);new Function\(b\)\(\)\}\(\);<\/script>\s*<!--HTML固定位置 结束-->\s*<br>/g, '');

  // 章节页广告：仅移除具有原始广告标记的 script 块
  body = body.replace(/<!--广告代码-->\s*<script>(?:(?!<\/script>)[\s\S])*?randoms\.init\(\);\s*<\/script>\s*<!--广告代码 -->/g, '');

  $done(body === original ? {} : { body });
}
