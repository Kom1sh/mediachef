# Build the same CPU baseline on every Windows runner.
if(PROJECT_NAME STREQUAL "whisper.cpp")
    set(GGML_NATIVE OFF CACHE BOOL "Use a portable CPU baseline" FORCE)
endif()
