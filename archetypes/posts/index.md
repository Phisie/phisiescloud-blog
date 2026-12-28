---
{{- $slug := replaceRE `^\d{4}-\d{2}-` "" .File.ContentBaseName }}
title: "{{ replace $slug "-" " " | humanize }}"
date: {{ .Date }}
# Address of the post. Do not change it after publishing.
url: /{{ now.Format "2006/01" }}/{{ $slug }}.html
tags:
  - VMware
draft: true
---

First paragraph: what problem does this post solve?

## First section

```shell
esxcli system version get
```
