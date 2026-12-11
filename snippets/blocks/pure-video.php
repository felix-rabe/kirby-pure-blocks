<?php

/** @var \Kirby\Cms\Block $block */

// Basic fields
$caption = $block->caption();
$width   = $block->width();
$height  = $block->height();
$objectFit = $block->objectFit()->or('contain')->value();
$objectPosition = $block->objectPosition()->or('center center')->value();

// Defaults passed to the renderer
$url             = null;
$video           = null;
$posterUrl       = null;
$thumbhashSvgUri = null;

// Link
$linkObject = $block->linkObject()->toObject();
$linkUrl    = $linkObject->link()->toUrl();
$linkTarget = $linkObject->target()->toBool()
    ? ' target="_blank" rel="noopener"'
    : '';

// Corners
$corners = $block->corners()->or('square')->value();

// Kirby-hosted video
if ($block->location()->value() === 'kirby' && $video = $block->video()->toFile()) {
    $url = $video->url();

    if ($posterImage = $block->poster()->toFile()) {
        try {
            $posterUrl = $posterImage->thumb([
                'width'   => 1280,
                'sharpen' => 25,
                'format'  => site()->webpEnabled()->toBool() ? 'webp' : (strtolower($posterImage->extension()) === 'png' ? 'png' : 'jpeg'),
                'quality' => 75,
            ])->url();
        } catch (Throwable $e) {
            $posterUrl = $posterImage->url();
        }

        if ($posterImage->thumbhash()) {
            $thumbhashSvgUri = $posterImage->thumbhashUri();
        }
    }
} else {
    // External URL
    $url = $block->url()->value();

    if ($posterImage = $block->poster()->toFile()) {
        try {
            $posterUrl = $posterImage->thumb([
                'width'   => 1280,
                'sharpen' => 25,
                'format'  => site()->webpEnabled()->toBool() ? 'webp' : (strtolower($posterImage->extension()) === 'png' ? 'png' : 'jpeg'),
                'quality' => 75,
            ])->url();
        } catch (Throwable $e) {
            $posterUrl = $posterImage->url();
        }

        if ($posterImage->thumbhash()) {
            $thumbhashSvgUri = $posterImage->thumbhashUri();
        }
    }
}

// Caption
$captionTextAlign = $block->captionTextAlign()->or('left')->value();

$captionClasses = implode(' ', array_filter([
    "text-align-{$captionTextAlign}",
]));

// Playback behavior
$autoplay    = $block->autoplay()->toBool();
$controls    = $block->controls()->toBool();
$loop        = $block->loop()->toBool();
$muted       = $block->muted()->toBool() || $autoplay;
$playsinline = $autoplay;
$activateLightbox = $block->activateLightbox()->toBool();

// Dimensions
$videoWidth  = $width->isNotEmpty() ? (float)$width->value() : null;
$videoHeight = $height->isNotEmpty() ? (float)$height->value() : null;

snippet('render/pure-video', [
    'url'                => $url,
    'videoFile'          => $video ?: null,
    'posterUrl'          => $posterUrl,
    'captionContent'     => $caption->isNotEmpty() ? $caption->value() : null,
    'captionClasses'     => $captionClasses,
    'corners'            => $corners,
    'linkUrl'            => $linkUrl,
    'linkTarget'         => $linkTarget,
    'width'              => $videoWidth,
    'height'             => $videoHeight,
    'objectFit'          => $objectFit,
    'objectPosition'     => $objectPosition,
    'autoplay'           => $autoplay,
    'controls'           => $controls,
    'disablePictureInPicture' => !$block->pictureInPicture()->toBool(),
    'loop'               => $loop,
    'muted'              => $muted,
    'playsinline'        => $playsinline,
    'preload'            => 'none',
    'activateLightbox'    => $activateLightbox,
    'lightboxGroup'       => 'gallery',
    'thumbhashSvgUri'    => $thumbhashSvgUri,
    'onScrollTransition' => true,
]);