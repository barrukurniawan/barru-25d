#!/bin/sh
# mux.sh <film dir> <out.mp4>
ffmpeg -y -loglevel error -i "$1/build/video.mp4" -i "$1/build/mix.wav" -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=9 -ar 48000 -c:a aac -b:a 192k -movflags +faststart -shortest "$2" && ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of compact "$2"
