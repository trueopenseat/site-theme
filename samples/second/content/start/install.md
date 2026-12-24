+++
title = "Installing the registry"
weight = 1
description = "Start a registry and push a first package."

[extra]
nav_title = "Install"
+++

## Start it

Unpack the archive and start the server:

```bash
sample-registry serve --data ./data   # keeps the packages in ./data
```

{% callout(kind="note") %}
The [limits](@/reference/limits.md) apply from the first package.
{% end %}

## Push a package

{% callout(kind="warning") %}
A package that is pushed cannot be changed, only withdrawn.
{% end %}

```bash
sample-registry push ./hello-1.0.tar.gz
```
