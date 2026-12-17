function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const darkModeEnabled = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', darkModeEnabled);
}

function applyDarkModeFromLocalStorage() {
    const darkModeEnabled = localStorage.getItem('darkMode') === 'true';
    if (darkModeEnabled) {
        document.body.classList.add('dark-mode');
    }
}

document.addEventListener('DOMContentLoaded', applyDarkModeFromLocalStorage);

if (document.body.classList.contains('anime-page')) {
    let watchedAnimeList = [];
    let mangaList = [];

    // Load anime first so a manga.json problem can never stop the anime page.
    fetch('anime.json')
        .then(response => response.json())
        .then(data => {
            watchedAnimeList = data;
            initializeAnimePage();
        })
        .catch(error => console.error('Error loading anime list:', error));

    // Manga loads independently from anime.json.
    fetch('manga.json')
        .then(response => response.json())
        .then(data => {
            mangaList = data;
        })
        .catch(error => console.error('Error loading manga list:', error));

    function initializeAnimePage() {
        const container = document.querySelector('main');
        const counter = document.getElementById('animeCounter');

        const searchBar = document.getElementById('searchBar');
        const watchedButton = document.getElementById('watchedButton');
        // Keep the existing HTML id so this works with your original anime.html.
        const mangaButton = document.getElementById('queueButton') || document.getElementById('mangaButton');
        const langENButton = document.getElementById('langEN');
        const langJPButton = document.getElementById('langJP');
        const langROMButton = document.getElementById('langROM');
        const titleElement = document.querySelector('header h1');
        const filterContainer = document.getElementById('filterContainer');
        const filterToggleButton = document.getElementById('filterToggleButton');
        const filterHeading = filterContainer ? filterContainer.querySelector('h2') : null;
        const filterControl = filterToggleButton || filterHeading;
        const filterBox = document.getElementById('filterOptions') || (filterContainer ? filterContainer.querySelector('.filter-box') : null);

        let currentList = watchedAnimeList;
        let currentView = 'watched';
        let currentLang = 'EN';

        // Turn the old Queue button into Manga without requiring a new HTML id.
        if (mangaButton) {
            mangaButton.textContent = 'Manga';
        }

        // Make either version of the Filter control clickable and start collapsed.
        if (filterControl && filterBox) {
            filterControl.style.cursor = 'pointer';
            filterControl.style.userSelect = 'none';
            filterControl.setAttribute('aria-expanded', 'false');

            // The original version uses an h2; make it keyboard-accessible too.
            if (!filterToggleButton) {
                filterControl.setAttribute('role', 'button');
                filterControl.setAttribute('tabindex', '0');
            }

            filterBox.hidden = true;
            filterBox.style.display = 'none';

            const toggleFilter = () => {
                const isHidden = filterBox.hidden || filterBox.style.display === 'none';
                filterBox.hidden = !isHidden;
                filterBox.style.display = isHidden ? 'flex' : 'none';
                filterControl.setAttribute('aria-expanded', String(isHidden));
            };

            filterControl.addEventListener('click', toggleFilter);
            filterControl.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggleFilter();
                }
            });
        }

        searchBar.addEventListener('input', filterAnimeList);
        watchedButton.addEventListener('click', () => switchList('watched'));
        if (mangaButton) {
            mangaButton.addEventListener('click', () => switchList('manga'));
        }
        document.querySelectorAll('input[name="genre"], input[name="type"]').forEach(checkbox => {
            checkbox.addEventListener('change', filterAnimeList);
        });
        langENButton.addEventListener('click', () => switchLanguage('EN'));
        langJPButton.addEventListener('click', () => switchLanguage('JP'));
        langROMButton.addEventListener('click', () => switchLanguage('ROM'));

        function switchList(list) {
            currentView = list;

            if (list === 'watched') {
                currentList = watchedAnimeList;
                watchedButton.classList.add('active');
                if (mangaButton) mangaButton.classList.remove('active');
                titleElement.textContent = 'Watched Animes';
                searchBar.placeholder = 'Search anime...';
            } else if (list === 'manga') {
                currentList = mangaList;
                if (mangaButton) mangaButton.classList.add('active');
                watchedButton.classList.remove('active');
                titleElement.textContent = 'Read Manga';
                searchBar.placeholder = 'Search manga...';
            }

            updateTotalCounter();
            filterAnimeList();
        }

        function switchLanguage(lang) {
            currentLang = lang;
            langENButton.classList.toggle('active', lang === 'EN');
            langJPButton.classList.toggle('active', lang === 'JP');
            langROMButton.classList.toggle('active', lang === 'ROM');
            updateAnimeTitles();
        }

        function updateAnimeTitles() {
            const animeCards = document.querySelectorAll('.anime-card');
            animeCards.forEach(card => {
                const cardTitle = card.querySelector('h2');
                const englishTitle = cardTitle.getAttribute('data-en-title');
                const japaneseTitle = cardTitle.getAttribute('data-jp-title');
                const romajiTitle = cardTitle.getAttribute('data-romaji-title');
                if (currentLang === 'EN') {
                    cardTitle.textContent = englishTitle;
                } else if (currentLang === 'JP') {
                    cardTitle.textContent = japaneseTitle;
                } else {
                    cardTitle.textContent = romajiTitle;
                }
            });
        }

        function displayAnimeList(list) {
            container.innerHTML = '';
            list.forEach(anime => {
                const animeCard = document.createElement('div');
                animeCard.classList.add('anime-card');

                const animeImage = document.createElement('img');
                const formattedAnime = formatTitle(anime.en);

				const imageExtensions = ['jpg', 'jpeg', 'png'];

				function tryImageExtension(index = 0) {
					if (index >= imageExtensions.length) {
						animeImage.src = 'images/default.jpg';
						return;
					}

					const imageSrc = `images/${formattedAnime}.${imageExtensions[index]}`;

					imageExists(imageSrc, function (exists) {
						if (exists) {
							animeImage.src = imageSrc;
						} else {
							tryImageExtension(index + 1);
						}
					});
				}

				tryImageExtension();

                animeImage.alt = anime.en;
                const animeTitle = document.createElement('h2');
                animeTitle.setAttribute('data-en-title', anime.en);
                animeTitle.setAttribute('data-jp-title', anime.jp);
                animeTitle.setAttribute('data-romaji-title', anime.romaji);
                if (currentLang === 'EN') {
                    animeTitle.textContent = anime.en;
                } else if (currentLang === 'JP') {
                    animeTitle.textContent = anime.jp;
                } else {
                    animeTitle.textContent = anime.romaji;
                }

                animeCard.appendChild(animeImage);
                animeCard.appendChild(animeTitle);
                container.appendChild(animeCard);
            });
        }

        function filterAnimeList() {
            const searchText = searchBar.value.toLowerCase();
            const selectedGenres = Array.from(document.querySelectorAll('input[name="genre"]:checked')).map(cb => cb.value);
            const selectedTypes = Array.from(document.querySelectorAll('input[name="type"]:checked')).map(cb => cb.value);

            const filteredList = currentList.filter(item => {
                const genreMatches = selectedGenres.length === 0 || item.genre.some(genre => selectedGenres.includes(genre));
                // TV/Movie/ONA/OVA are anime filters. Don't let them hide manga entries.
                const typeMatches = currentView === 'manga' || selectedTypes.length === 0 || selectedTypes.includes(item.type);
                const searchMatches = searchText === '' ||
                    item.en.toLowerCase().includes(searchText) ||
                    item.jp.toLowerCase().includes(searchText) ||
                    item.romaji.toLowerCase().includes(searchText);

                return genreMatches && typeMatches && searchMatches;
            });

            displayAnimeList(filteredList);
        }

        function imageExists(url, callback) {
            const img = new Image();
            img.onload = () => callback(true);
            img.onerror = () => callback(false);
            img.src = url;
        }

        function formatTitle(title) {
            return title.replace(/[^\w\s-]/g, '').toLowerCase().replace(/[\s-]+/g, '');
        }

        function updateTotalCounter() {
            if (currentView === 'watched') {
                counter.textContent = `Total Watched Anime: ${watchedAnimeList.length}`;
            } else {
                counter.textContent = `Total Manga Read: ${mangaList.length}`;
            }
        }

        switchList('watched');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const banners = [
        { img: 'images/bannergintama.jpg', title: 'Gintama', description: 'Zura Janai, Katsura Da' },
        { img: 'images/bannersg.jpg', title: 'Steins;Gate', description: 'Tu Tu Ruu' },
        { img: 'images/bannermia.jpg', title: 'Made In Abyss', description: 'VOH' },
        { img: 'images/bannerhxh.jpg', title: 'Hunter X Hunter', description: 'Chimera Ant arc best arc' },
        { img: 'images/bannerdn.jpg', title: 'Death Note', description: 'Do you know Shinigami love apples?' },
        { img: 'images/bannerjojo.jpg', title: 'JoJo', description: 'My name is Yoshikage Kira. I\'m 33 years old. My house is in the northeast section of Morioh, where all the villas are, and I am not married. I work as an employee for the Kame Yu department stores, and I get home every day by 8 PM at the latest. I don\'t smoke, but I occasionally drink. I\'m in bed by 11 PM, and make sure I get eight hours of sleep, no matter what. After having a glass of warm milk and doing about twenty minutes of stretches before going to bed, I usually have no problems sleeping until morning. Just like a baby, I wake up without any fatigue or stress in the morning. I was told there were no issues at my last check-up. I\'m trying to explain that I\'m a person who wishes to live a very quiet life. I take care not to trouble myself with any enemies, like winning and losing, that would cause me to lose sleep at night. That is how I deal with society, and I know that is what brings me happiness. Although, if I were to fight I wouldn\'t lose to anyone' },
        { img: 'images/bannerclannad.jpg', title: 'Clannad After Story', description: 'Starfish' },
        { img: 'images/bannerkdm.jpg', title: 'Kobayashi Dragon-Maid', description: 'How does a dragon\'s tail taste like?' },
        { img: 'images/banneronk.jpg', title: 'Oshi No Ko', description: 'Lies are the most exquisite love' },
        { img: 'images/bannerfrn.jpg', title: 'Frieren', description: 'Zoltraak' },
    ];

    let currentBanner = 0;
    const bannerElement = document.getElementById('banner');
    const bannerTitle = document.getElementById('bannerTitle');
    const bannerDescription = document.getElementById('bannerDescription');
    const bannerIndicator = document.getElementById('bannerIndicator');

    // index.html and japanese.html use this same script but do not have a banner.
    if (!bannerElement || !bannerTitle || !bannerDescription || !bannerIndicator) {
        return;
    }

    function updateBanner() {
        const { img, title, description } = banners[currentBanner];
        bannerElement.style.backgroundImage = `url(${img})`;
        bannerTitle.textContent = title;
        bannerDescription.textContent = description;
    }

    function nextBanner() {
        currentBanner = (currentBanner + 1) % banners.length;
        updateBanner();
    }

    function prevBanner() {
        currentBanner = (currentBanner - 1 + banners.length) % banners.length;
        updateBanner();
    }

    // Initialize the banner
    updateBanner();
    // Set interval for banner rotation
    let bannerInterval = setInterval(nextBanner, 5000);

    bannerElement.addEventListener('mouseenter', () => {
        clearInterval(bannerInterval);
        bannerIndicator.style.display = 'block'; // Show the indicator
    });

    bannerElement.addEventListener('mouseleave', () => {
        bannerInterval = setInterval(nextBanner, 5000);
        bannerIndicator.style.display = 'none'; // Hide the indicator
    });

    // Add event listeners to the arrow buttons
    document.querySelector('.banner-arrow.left').addEventListener('click', prevBanner);
    document.querySelector('.banner-arrow.right').addEventListener('click', nextBanner);
});
