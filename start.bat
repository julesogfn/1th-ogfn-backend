:start
@echo off
title Arc Backend
bun --no-deprecation --no-warnings --disable-warning=ExperimentalWarning build/index.js
@echo on
goto start