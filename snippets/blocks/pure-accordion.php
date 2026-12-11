<?php
$sizes = ['xxs', 'xs', 's', 'sm', 'm', 'ml', 'l', 'xl', 'xxl', '3xl', '4xl'];
$titleSize = $block->titleFontSize()->value();
$contentSize = $block->contentFontSize()->value();
$titleSize = in_array($titleSize, $sizes, true) ? $titleSize : 's';
$contentSize = in_array($contentSize, $sizes, true) ? $contentSize : 's';
$iconType = $block->iconType()->value() === 'plus' ? 'plus' : 'arrow';
$items = $block->items()->toStructure();
?>
<?php if ($items->isNotEmpty()): ?>
<?php $accordionEffect = site()->onScrollTransitions()->or('none')->value(); ?>
<section class="pure-accordion" data-pure-accordion data-pure-accordion-effect="<?= esc($accordionEffect, 'attr') ?>" <?= pureOnScrollAttribute() ?>>
    <?php foreach ($items as $item): ?>
        <details class="pure-accordion__item">
            <summary class="pure-accordion__summary font-size-<?= esc($titleSize, 'attr') ?>">
                <span><?= esc($item->title()) ?></span>
                <?php if ($iconType === 'plus'): ?>
                <svg class="pure-accordion__plus" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path class="pure-accordion__plus-vertical" d="M12 5v14"/></svg>
                <?php else: ?>
                <svg class="pure-accordion__arrow" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>
                <?php endif ?>
            </summary>
            <div class="pure-accordion__content font-size-<?= esc($contentSize, 'attr') ?>"><?= $item->text()->kt() ?></div>
        </details>
    <?php endforeach ?>
</section>
<?php endif ?>
