"""python record.py FROM TO: makes the camera out of tools/render/render.c, which plays the app on a
computer. Every picture goes to the standard output, sixty a second, and a script may also say:

  quiet 1            it is not filmed any more; quiet 0, it is
  mark NAME          what follows is NAME
  bring ID VERSION MS    an app is downloaded, then installed
"""
import sys

s = open(sys.argv[1], encoding='utf-8').read()


def swap(a, b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a, b)

swap('#define FRAME_MS 16\n', '''static int g_n;
#define FRAME_MS (g_n % 3 == 2 ? 16 : 17)
static FILE* g_marks;
''')
swap('static void frame(struct input* in)\n{', '''static int g_quiet;
static void keep(void)
{
    static unsigned char rgb[SCREEN_W * SCREEN_H * 3];
    if(g_quiet)
        return;
    for(size_t i = 0; i < (size_t)SCREEN_W * SCREEN_H; i++)
    {
        uint32_t p = g_screen.px[i];
        rgb[3 * i] = (unsigned char)(p >> 16), rgb[3 * i + 1] = (unsigned char)(p >> 8), rgb[3 * i + 2] = (unsigned char)p;
    }
    if(fwrite(rgb, 1, sizeof(rgb), stdout) != sizeof(rgb))
        exit(1);
    g_n++;
}

static void frame(struct input* in)
{''')
swap('    in->dt = FRAME_MS / 1000.0f;\n    if(!app_frame(&g_app, in))\n        return;\n', '    in->dt = 1 / 60.0f;\n    if(!app_frame(&g_app, in))\n    {\n        keep();\n        return;\n    }\n')
swap('    gallery_wait();\n}', '    gallery_wait();\n    keep();\n}')
s = s.replace('    printf("%s: ', '    fprintf(stderr, "%s: ')
swap('    else if(!strcmp(command, "bench")) bench();\n', '''    else if(!strcmp(command, "bench")) bench();
    else if(!strcmp(command, "quiet")) g_quiet = atoi(rest);
    else if(!strcmp(command, "mark")) fprintf(g_marks, "%s %d\\n", rest, g_n), fflush(g_marks);
    else if(!strcmp(command, "bring")) /* ID VERSION MS: it is downloaded, then installed */
    {
        char id[40], version[16], text[120];
        int ms = 0, n;
        sscanf(rest, "%39s %15s %d", id, version, &ms);
        n = ms * 60 / 1000;
        for(int i = 0; i <= n; i++)
        {
            float t = (float)i / n, d = t < 0.84f ? t / 0.84f : (t - 0.84f) / 0.16f;
            snprintf(text, sizeof(text), "%s here=no task=%d done=%d", id, t < 0.84f ? 2 : 3, (int)(100 * d));
            set_app(text);
            frame(&(struct input){0});
        }
        snprintf(text, sizeof(text), "%s here=%s", id, version);
        set_app(text);
    }
''')
swap('    if(argc != 4)\n', '    if(argc != 5 || !(g_marks = fopen(argv[4], "w")))\n')
open(sys.argv[2], 'w', encoding='utf-8', newline='\n').write(s)
