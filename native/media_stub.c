#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

// Non-macOS targets keep the game core buildable without AppKit.
// The UI falls back to text and silent media when these weak symbols are used.
#if defined(__GNUC__) || defined(__clang__)
#define TT_WEAK __attribute__((weak))
#else
#define TT_WEAK
#endif

TT_WEAK bool tt_images(uint8_t *out, size_t size) {
    (void)out;
    (void)size;
    return false;
}

TT_WEAK bool tt_xq_images(uint8_t *out, size_t size) {
    (void)out;
    (void)size;
    return false;
}

TT_WEAK bool tt_call(uint64_t tile) {
    (void)tile;
    return false;
}
