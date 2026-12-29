#import <AppKit/AppKit.h>
#include <stdint.h>

static NSURL *asset(NSString *name) {
    NSURL *folder = NSBundle.mainBundle.executableURL.URLByDeletingLastPathComponent;
    NSURL *url = [folder URLByAppendingPathComponent:[@"assets" stringByAppendingPathComponent:name]];
    if ([NSFileManager.defaultManager fileExistsAtPath:url.path]) return url;
    return [NSURL fileURLWithPath:[@"assets" stringByAppendingPathComponent:name]];
}

static bool readImage(NSString *path, uint8_t *out, size_t size) {
    NSData *data = [NSData dataWithContentsOfURL:asset(path)];
    if (data.length != size) return false;
    memcpy(out, data.bytes, size);
    return true;
}

bool tt_images(uint8_t *out, size_t size) {
    return readImage(@"mahjong/table.rgba", out, size);
}

bool tt_xq_images(uint8_t *out, size_t size) {
    return readImage(@"xiangqi/table.rgba", out, size);
}

bool tt_call(uint64_t tile) {
    static NSSound *sound;
    [sound stop];
    if (tile == 68 || tile > 71) return true;
    NSString *name = tile >= 69 ? @[@"xiangqi/select.wav", @"xiangqi/move.wav", @"xiangqi/capture.wav"][tile-69] : [NSString stringWithFormat:@"mahjong/%llu.wav", (unsigned long long)tile];
    sound = [[NSSound alloc] initWithContentsOfURL:asset(name) byReference:NO];
    return [sound play];
}
