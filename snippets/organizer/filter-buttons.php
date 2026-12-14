<?php
/**
 * FILE: /site/snippets/organizer/filter-buttons.php
 */

$enabled           = isset($enabled) ? (bool)$enabled : false;
$groupEnabled      = isset($groupEnabled) ? (bool)$groupEnabled : false;
$dateEnabled       = isset($dateEnabled) ? (bool)$dateEnabled : false;
$multiSelect       = isset($multiSelect) ? (bool)$multiSelect : false;
$enableItemScaler  = isset($enableItemScaler) ? (bool)$enableItemScaler : false;
$items             = $items ?? null;
$scopeClass        = isset($scopeClass) ? (string)$scopeClass : '';
$buttonsClass      = isset($buttonsClass) ? (string)$buttonsClass : 'filter-buttons';
$itemSelector      = isset($itemSelector) ? (string)$itemSelector : '';
$labelAll          = isset($labelAll) ? (string)$labelAll : 'All';
$margin            = isset($margin) ? (string)$margin : 'none';
$organizerId       = isset($organizerId) ? (string)$organizerId : '';

// NEW: Sticky Settings
$isSticky          = isset($isSticky) ? (bool)$isSticky : false;
$stickyTop         = isset($stickyTop) ? (string)$stickyTop : 'none';

// Exit only if there is truly nothing to render
if ((!$enabled && !$groupEnabled && !$dateEnabled && !$enableItemScaler) || !$items || $scopeClass === '' || $itemSelector === '') {
    return;
}

$allTags   = [];
$allGroups = [];
$allYears  = [];

foreach ($items as $p) {
    if ($enabled) {
        foreach (fieldTags($p, 'tags') as $t) {
            $t = trim((string)$t);
            if ($t !== '') $allTags[] = $t;
        }
    }

    if ($groupEnabled) {
        foreach (fieldTags($p, 'groups') as $g) {
            $g = trim((string)$g);
            if ($g !== '') $allGroups[] = $g;
        }
    }

    if ($dateEnabled) {
        try {
            if ($p->date()->isNotEmpty()) {
                $y = trim((string)$p->date()->toDate('Y'));
                if ($y !== '') $allYears[] = $y;
            }
        } catch (\Throwable $e) {
        }
    }
}

$tags   = array_values(array_unique($allTags));
$groups = array_values(array_unique($allGroups));
$years  = array_values(array_unique($allYears));

sort($tags, SORT_NATURAL | SORT_FLAG_CASE);
sort($groups, SORT_NATURAL | SORT_FLAG_CASE);
rsort($years, SORT_NATURAL);

$uid = 'fb-' . substr(md5($scopeClass . $buttonsClass . $itemSelector . microtime(true)), 0, 10);
$scaleId = 'scale-' . $uid;

$filterConfig = [
    'scopeClass'   => $scopeClass,
    'itemSelector' => $itemSelector,
    'multi'        => $multiSelect,
];

// Generate dynamic classes based on settings
$wrapperClasses = classList([
    'filter-buttons',
    htmlspecialchars($buttonsClass, ENT_QUOTES, 'UTF-8'),
    'margin-bottom-' . $margin,
    $isSticky ? 'is-sticky' : '', // Triggers sticky behavior in CSS
    $isSticky && $stickyTop !== 'none' ? 'sticky-top-' . $stickyTop : ''
]);
?>

<div class="<?= $wrapperClasses ?>"
     data-filter-buttons="<?= $uid ?>"
     data-filter-config="<?= htmlspecialchars(json_encode($filterConfig), ENT_QUOTES, 'UTF-8') ?>"
     role="group"
         <?= pureOnScrollAttribute() ?>
    >

  <?php if ($enabled || $groupEnabled || $dateEnabled): ?>
    <button type="button" class="btn filter-btn filter-btn-all active" data-type="all" data-value="*" aria-pressed="true">
      <?= htmlspecialchars($labelAll, ENT_QUOTES, 'UTF-8') ?>
    </button>
  <?php endif; ?>

  <?php if ($enabled): ?>
    <?php foreach ($tags as $tag): ?>
      <?php $slug = str_replace(' ', '-', strtolower($tag)); ?>
      <button type="button"
              class="btn filter-btn"
              data-type="tag"
              data-value="<?= $slug ?>"
              data-label="<?= htmlspecialchars($tag, ENT_QUOTES, 'UTF-8') ?>"
              aria-pressed="false">
        <?= htmlspecialchars($tag, ENT_QUOTES, 'UTF-8') ?>
      </button>
    <?php endforeach ?>
  <?php endif ?>

  <?php if ($groupEnabled): ?>
    <?php foreach ($groups as $group): ?>
      <?php $slug = str_replace(' ', '-', strtolower($group)); ?>
      <button type="button"
              class="btn filter-btn filter-btn-group"
              data-type="group"
              data-value="<?= $slug ?>"
              data-label="<?= htmlspecialchars($group, ENT_QUOTES, 'UTF-8') ?>"
              aria-pressed="false">
        <?= htmlspecialchars($group, ENT_QUOTES, 'UTF-8') ?>
      </button>
    <?php endforeach ?>
  <?php endif ?>

  <?php if ($dateEnabled): ?>
    <?php foreach ($years as $year): ?>
      <button type="button"
              class="btn filter-btn filter-btn-year"
              data-type="year"
              data-value="<?= $year ?>"
              aria-pressed="false">
        <?= htmlspecialchars($year, ENT_QUOTES, 'UTF-8') ?>
      </button>
    <?php endforeach ?>
  <?php endif ?>

  <?php if ($enableItemScaler): ?>
    <?php snippet('organizer/scale', [
        'scaleId' => $scaleId,
        'organizerId' => $organizerId,
    ]) ?>
  <?php endif; ?>
</div>

