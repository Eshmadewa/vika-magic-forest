# Игровые ресурсы

Обе растровые иллюстрации созданы встроенным инструментом ImageGen для этого проекта. Фотография использована как визуальный референс Вики, а не как изображение внутри игры. Оригинальная фотография не копировалась в проект, сборку или архив.

## Вика

`assets/vika-sheet.png` — PNG 1774×887 с настоящим прозрачным альфа-каналом. Сетка 4×2: ожидание, два кадра бега, прыжок, приземление, получение урона, радость, победа. Бег влево отражает те же кадры. Кадры выделены по измеренным границам непрозрачных пикселей; метаданные находятся в `prepareFrames()` файла `renderer.js`.

Промпт генерации:

> Use case: illustration-story. Create a production 2D platformer character SPRITE SHEET based on the attached reference photograph of Vika. Preserve her recognizable face, warm skin, dark brown almond eyes, long dark brown hair worn loose with side swept fringe, rounded cheeks, lavender purple puff sleeve dress with tiny pearl details. Cheerful kind child. High quality hand painted storybook game art with clean readable silhouette, gentle highlights and fine dark plum outlines, consistent proportions. Transparent background. EXACT evenly spaced 4 columns by 2 rows grid, all 8 cells equal sized, every character full body centered, feet at same baseline, no overlap between cells. Each frame same Vika, facing right in three quarter view with face visible. Row 1: idle smiling, running pose left foot forward, running pose right foot forward, airborne jump hands out. Row 2: landing crouched slightly, hurt surprised but not scared hands up, rescue joy hands up smiling, victory celebrating both arms up. Dress knee length adapted for running, lavender shoes. No weapons, no text, no labels, no other people or objects, no shadows outside character. Each cell must have ample transparent margins. Strong recognizable reference likeness is highest priority.

Последующая правка через тот же встроенный инструмент: удалить весь светлый фон, сохранить персонажей и геометрию 4×2, добиться нулевой альфы между персонажами и в углах. Проверено: альфа углового пикселя равна 0. Графика не обрабатывалась сторонними сервисами в ходе игры.

## Лес

`assets/forest.png` — PNG 1536×1024. Отражённые экземпляры соединяются при прокрутке; поверх расположены дополнительные деревья, растения, мостики, платформы, светлячки и паутина.

Промпт генерации:

> Use case illustration-story. Asset: wide backdrop for a beautiful children's 2D side scrolling platformer. Premium hand-painted storybook forest, cozy magical woodland, layered enormous old trees forming a leafy canopy, soft mint and turquoise distant woodland, warm golden sunbeams filtering through leaves, little glimmering fireflies, flower covered moss, glowing pale turquoise mushrooms, delicate lilac flowers and fern fronds, a little stream winding into distance. Rich emerald teal, fresh sage greens and warm golden light, refined painterly texture, fine organic detail, soft atmospheric depth, joyful and inviting never scary. Broad horizontal panoramic composition. The visible playable terrain and characters will be added in front separately so keep lower half relatively calm and open. Eye level view with horizontal forest floor near bottom 85%. No characters, no animals, no letters or text, no user interface. Make left and right edges visually compatible for side scrolling repeating backgrounds. Landscape 1536x1024.

## Остальные ресурсы

Зверята, пауки, Королева, мостики, грибы, звёздочки, деревья, паутина и конфетти рисуются кодом Canvas в одной пастельной лесной палитре. Иконка `assets/icon.svg` создана в проекте. Системный символ белочки в интерфейсе может немного отличаться на разных ОС.

Музыка и эффекты синтезируются из локальных нот и огибающих в `audio.js`. Есть три самостоятельные последовательности: лес, Королева, победа. Внешние аудиозаписи и загрузки шрифтов не используются.
