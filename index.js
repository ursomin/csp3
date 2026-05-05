/*
 * Name: Gyumin Kim
 * Date: May 5, 2026
 * Section: IAB 6068
 *
 * This file contains the JavaScript to fetch movie data from the TMDB API
 * based on user mood selection and dynamically updates the DOM.
 */

'use strict';

(function () {
  /*
   * 이 부분은 TMDB API 요청에 필요한 기본 설정값이다.
   * API_KEY는 네가 발급받은 TMDB API key로 바꿔야 한다.
   * BASE_URL은 영화 목록을 조건별로 검색하는 discover/movie API 주소이고,
   * IMAGE_BASE_URL은 poster_path 앞에 붙여서 포스터 이미지를 만드는 주소이다.
   */
  const API_KEY = 'ced706b81a84f09759f77074917fe3eb';
  const BASE_URL = 'https://api.themoviedb.org/3/discover/movie';
  const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';

  /*
   * 이 객체는 사용자의 기분별 추천 조건을 모아둔 곳이다.
   * label과 description은 화면에 보여줄 문구이고,
   * genres는 TMDB에서 포함할 장르 번호이다.
   * withoutGenres는 API 요청 단계에서 제외할 장르 번호이고,
   * blockedGenreIds는 JS에서 한 번 더 제외할 장르 번호이다.
   *
   * 장르 번호 참고:
   * 12 = Adventure, 16 = Animation, 18 = Drama
   * 27 = Horror, 28 = Action, 35 = Comedy
   * 53 = Thriller, 80 = Crime, 9648 = Mystery
   * 10749 = Romance, 10751 = Family, 10752 = War
   */
  const MOODS = {
    sad: {
      label: '우울할 때',
      description: '오늘은 웃어도 괜찮아요. 밝고 따뜻한 영화들을 골라봤어요.',

      /*
       * 35 = Comedy, 10751 = Family
       * Comedy이면서 Family인 영화를 찾는다.
       */
      genres: '35,10751',

      /*
       * 제외 장르:
       * 27 = Horror, 53 = Thriller, 80 = Crime
       * 9648 = Mystery, 10752 = War, 28 = Action
       */
      withoutGenres: '27,53,80,9648,10752,28',
      blockedGenreIds: [27, 53, 80, 9648, 10752, 28],
    },

    excited: {
      label: '신날 때',
      description: '텐션을 더 올려줄 액션, 모험, 코미디 영화를 추천해드릴게요.',

      /*
       * 28 = Action, 12 = Adventure, 35 = Comedy
       * 셋 중 하나라도 포함된 영화를 찾는다.
       */
      genres: '28|12|35',

      /*
       * 제외 장르:
       * 27 = Horror, 10752 = War, 80 = Crime
       */
      withoutGenres: '27,10752,80',
      blockedGenreIds: [27, 10752, 80],
    },

    romantic: {
      label: '설레고 싶을 때',
      description: '마음이 간질간질해지는 로맨스 영화를 준비했어요.',

      /*
       * 10749 = Romance
       * 설레는 분위기를 위해 로맨스 장르 중심으로 검색한다.
       */
      genres: '10749',

      /*
       * 제외 장르:
       * 27 = Horror, 53 = Thriller, 80 = Crime
       * 9648 = Mystery, 10752 = War
       */
      withoutGenres: '27,53,80,9648,10752',
      blockedGenreIds: [27, 53, 80, 9648, 10752],
    },

    scary: {
      label: '무서운 거 땡길 때',
      description: '긴장감 있는 공포와 스릴러 영화를 추천해드릴게요.',

      /*
       * 27 = Horror, 53 = Thriller
       * 무서운 영화를 원하는 경우이므로 공포와 스릴러 장르를 사용한다.
       */
      genres: '27|53',

      /*
       * 이 기분에서는 공포와 스릴러가 목적이므로 제외 장르를 따로 두지 않는다.
       */
      withoutGenres: '',
      blockedGenreIds: [],
    },

    family: {
      label: '애인과 함께 보고 싶을 때',
      description: '애인과 함께 편하게 볼 수 있는 영화를 추천해드릴게요.',

      /*
       * 10751 = Family
       */
      genres: '10751',

      /*
       * 제외 장르:
       * 27 = Horror, 53 = Thriller, 80 = Crime
       * 9648 = Mystery, 10752 = War, 28 = Action
       */
      withoutGenres: '27,53,80,9648,10752,28',
      blockedGenreIds: [27, 53, 80, 9648, 10752, 28],
    },
  };

  /*
   * 페이지가 완전히 로드되면 init 함수를 실행한다.
   * init 함수 안에서 HTML 버튼과 JavaScript 함수를 연결한다.
   */
  window.addEventListener('load', init);

  /**
   * Sets up event listeners for all mood buttons.
   * @returns {void}
   */
  function init() {
    document.getElementById('sad-btn').addEventListener('click', selectSadMood);
    document
      .getElementById('excited-btn')
      .addEventListener('click', selectExcitedMood);
    document
      .getElementById('romantic-btn')
      .addEventListener('click', selectRomanticMood);
    document
      .getElementById('scary-btn')
      .addEventListener('click', selectScaryMood);
    document
      .getElementById('family-btn')
      .addEventListener('click', selectFamilyMood);
  }

  /*
   * 아래 함수들은 각각의 버튼이 눌렸을 때 실행된다.
   * 버튼마다 fetch 코드를 반복하지 않고,
   * fetchMoviesByMood 함수에 기분 key만 넘겨서 코드 중복을 줄인다.
   */

  /**
   * Fetches movies for the sad mood.
   * @returns {void}
   */
  function selectSadMood() {
    fetchMoviesByMood('sad');
  }

  /**
   * Fetches movies for the excited mood.
   * @returns {void}
   */
  function selectExcitedMood() {
    fetchMoviesByMood('excited');
  }

  /**
   * Fetches movies for the romantic mood.
   * @returns {void}
   */
  function selectRomanticMood() {
    fetchMoviesByMood('romantic');
  }

  /**
   * Fetches movies for the scary mood.
   * @returns {void}
   */
  function selectScaryMood() {
    fetchMoviesByMood('scary');
  }

  /**
   * Fetches movies for the family mood.
   * @returns {void}
   */
  function selectFamilyMood() {
    fetchMoviesByMood('family');
  }

  /*
   * 이 함수는 실제로 TMDB API에 요청을 보내는 핵심 함수이다.
   * randomPage를 사용해서 매번 같은 결과만 나오지 않게 한다.
   * with_genres로 원하는 장르를 포함시키고,
   * without_genres로 원하지 않는 장르를 제외한다.
   */

  /**
   * Fetches movie recommendations for the selected mood.
   * @param {string} moodKey - The key representing the selected mood.
   * @returns {void}
   */
  function fetchMoviesByMood(moodKey) {
    const mood = MOODS[moodKey];
    const randomPage = Math.floor(Math.random() * 10) + 1;
    let url =
      BASE_URL +
      '?api_key=' +
      API_KEY +
      '&language=ko-KR' +
      '&sort_by=popularity.desc' +
      '&include_adult=false' +
      '&vote_average.gte=6.5' +
      '&vote_count.gte=300' +
      '&page=' +
      randomPage +
      '&with_genres=' +
      mood.genres;

    if (mood.withoutGenres !== '') {
      url += '&without_genres=' + mood.withoutGenres;
    }

    updateMoodText(mood);
    clearResults();

    fetch(url)
      .then(checkStatus)
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        displayMovies(data, mood);
      })
      .catch(handleError);
  }

  /*
   * 이 함수는 사용자가 선택한 기분에 맞게 화면 위쪽 문구를 바꾼다.
   * 새로운 기분을 선택할 때 이전 에러 메시지도 함께 지운다.
   */

  /**
   * Updates the title and description area for the selected mood.
   * @param {Object} mood - The mood information object.
   * @returns {void}
   */
  function updateMoodText(mood) {
    document.getElementById('mood-title').textContent = mood.label;
    document.getElementById('mood-description').textContent = mood.description;
    document.getElementById('error-message').textContent = '';
  }

  /*
   * 이 함수는 API에서 받아온 영화 목록을 화면에 보여준다.
   * 먼저 금지 장르가 포함된 영화를 제거하고,
   * 남은 영화들을 섞은 다음 최대 8개만 카드로 만들어 출력한다.
   */

  /**
   * Displays randomly selected movie cards on the page.
   * @param {Object} data - The movie data returned from the TMDB API.
   * @param {Object} mood - The selected mood information.
   * @returns {void}
   */
  function displayMovies(data, mood) {
    const results = document.getElementById('movie-results');
    const allowedMovies = getAllowedMovies(data.results, mood);
    const randomMovies = getRandomMovies(allowedMovies, 8);

    if (randomMovies.length === 0) {
      showNoResultsMessage();
      return;
    }

    for (let i = 0; i < randomMovies.length; i++) {
      const movieCard = createMovieCard(randomMovies[i], mood);
      results.appendChild(movieCard);
    }
  }

  /*
   * 이 함수는 영화 목록 중에서 현재 기분에 맞지 않는 영화를 제거한다.
   * 예를 들어 '우울할 때'에서는 공포, 스릴러, 범죄, 전쟁 장르가
   * 들어간 영화를 제외한다.
   */

  /**
   * Returns movies that are allowed for the selected mood.
   * @param {Object[]} movies - The movie list from the API response.
   * @param {Object} mood - The selected mood information.
   * @returns {Object[]} A filtered movie list.
   */
  function getAllowedMovies(movies, mood) {
    const allowedMovies = [];

    for (let i = 0; i < movies.length; i++) {
      if (isMovieAllowedForMood(movies[i], mood)) {
        allowedMovies.push(movies[i]);
      }
    }

    return allowedMovies;
  }

  /*
   * 이 함수는 영화 하나가 현재 기분에 맞는지 검사한다.
   * movie.genre_ids 안에 blockedGenreIds 중 하나라도 들어 있으면
   * false를 반환해서 해당 영화를 제외한다.
   */

  /**
   * Checks whether a movie contains blocked genres for the selected mood.
   * @param {Object} movie - A movie object from the TMDB API response.
   * @param {Object} mood - The selected mood information.
   * @returns {boolean} True if the movie is allowed, false otherwise.
   */
  function isMovieAllowedForMood(movie, mood) {
    for (let i = 0; i < movie.genre_ids.length; i++) {
      if (hasBlockedGenre(movie.genre_ids[i], mood.blockedGenreIds)) {
        return false;
      }
    }

    return true;
  }

  /*
   * 이 함수는 특정 장르 번호가 제외 목록에 들어 있는지 확인한다.
   * 제외 목록에 있으면 true, 없으면 false를 반환한다.
   */

  /**
   * Checks whether one genre id is in the blocked genre list.
   * @param {number} genreId - The genre id of a movie.
   * @param {number[]} blockedGenreIds - Genre ids that should be excluded.
   * @returns {boolean} True if the genre is blocked, false otherwise.
   */
  function hasBlockedGenre(genreId, blockedGenreIds) {
    for (let i = 0; i < blockedGenreIds.length; i++) {
      if (genreId === blockedGenreIds[i]) {
        return true;
      }
    }

    return false;
  }

  /*
   * 이 함수는 허용된 영화 목록 중에서 랜덤으로 count개를 뽑는다.
   * 먼저 영화 목록을 섞고, 앞에서부터 필요한 개수만 selectedMovies에 넣는다.
   */

  /**
   * Returns a randomly selected list of movies.
   * @param {Object[]} movies - The movie list to choose from.
   * @param {number} count - The number of movies to return.
   * @returns {Object[]} A randomly selected movie list.
   */
  function getRandomMovies(movies, count) {
    const shuffledMovies = shuffleMovies(movies);
    const selectedMovies = [];

    for (let i = 0; i < count && i < shuffledMovies.length; i++) {
      selectedMovies.push(shuffledMovies[i]);
    }

    return selectedMovies;
  }

  /*
   * 이 함수는 영화 배열을 랜덤하게 섞는다.
   * 원본 배열을 직접 바꾸지 않기 위해 slice로 복사본을 만든 뒤,
   * Fisher-Yates 방식으로 배열의 순서를 섞는다.
   */

  /**
   * Returns a shuffled copy of the movie list.
   * @param {Object[]} movies - The movie list to shuffle.
   * @returns {Object[]} A shuffled movie list.
   */
  function shuffleMovies(movies) {
    const shuffledMovies = movies.slice();

    for (let i = shuffledMovies.length - 1; i > 0; i--) {
      const randomIndex = Math.floor(Math.random() * (i + 1));
      const temporaryMovie = shuffledMovies[i];

      shuffledMovies[i] = shuffledMovies[randomIndex];
      shuffledMovies[randomIndex] = temporaryMovie;
    }

    return shuffledMovies;
  }

  /*
   * 이 함수는 영화 하나를 화면에 보여줄 카드 형태로 만든다.
   * 제목, 포스터, 평점, 개봉일, 추천 이유, 줄거리를 각각 DOM 요소로
   * 만들고 appendChild로 붙인다.
   */

  /**
   * Creates one movie card element.
   * @param {Object} movie - A movie object from the TMDB API response.
   * @param {Object} mood - The selected mood information.
   * @returns {HTMLElement} The completed movie card element.
   */
  function createMovieCard(movie, mood) {
    const card = document.createElement('article');
    const title = document.createElement('h3');
    const rating = document.createElement('p');
    const releaseDate = document.createElement('p');
    const overview = document.createElement('p');

    card.classList.add('movie-card');

    title.textContent = movie.title;
    rating.textContent = '평점: ' + movie.vote_average;
    releaseDate.textContent =
      '개봉일: ' + getReleaseDateText(movie.release_date);
    overview.textContent = getShortOverview(movie.overview, 120);

    rating.classList.add('movie-rating');
    releaseDate.classList.add('movie-release-date');
    overview.classList.add('movie-overview');

    card.appendChild(title);

    if (movie.poster_path) {
      card.appendChild(createPosterImage(movie));
    }

    card.appendChild(rating);
    card.appendChild(releaseDate);
    card.appendChild(overview);

    return card;
  }

  /*
   * 이 함수는 영화 포스터 이미지 요소를 만든다.
   * TMDB 응답의 poster_path는 전체 주소가 아니므로
   * IMAGE_BASE_URL을 앞에 붙여서 완성된 이미지 주소를 만든다.
   */

  /**
   * Creates a poster image element for a movie.
   * @param {Object} movie - A movie object from the TMDB API response.
   * @returns {HTMLImageElement} The poster image element.
   */
  function createPosterImage(movie) {
    const poster = document.createElement('img');

    poster.src = IMAGE_BASE_URL + movie.poster_path;
    poster.alt = movie.title + ' 포스터';

    return poster;
  }

  /*
   * 이 함수는 개봉일 정보가 있을 때는 그대로 보여주고,
   * 없을 때는 '정보 없음'이라는 대체 문구를 반환한다.
   */

  /**
   * Returns a readable release date text.
   * @param {string} releaseDate - The release date from the movie object.
   * @returns {string} A release date or fallback text.
   */
  function getReleaseDateText(releaseDate) {
    if (releaseDate) {
      return releaseDate;
    }

    return '정보 없음';
  }

  /*
   * 이 함수는 영화 줄거리가 너무 길 때 일정 길이까지만 잘라서 보여준다.
   * maxLength보다 긴 설명은 앞부분만 보여주고 끝에 "..."을 붙인다.
   * 줄거리 정보가 없으면 대체 문구를 반환한다.
   */

  /**
   * Returns a shortened movie overview.
   * @param {string} overview - The original movie overview.
   * @param {number} maxLength - The maximum number of characters to display.
   * @returns {string} A shortened overview or fallback text.
   */
  function getShortOverview(overview, maxLength) {
    if (!overview) {
      return '줄거리 정보가 없습니다.';
    }

    if (overview.length <= maxLength) {
      return overview;
    }

    return overview.substring(0, maxLength) + '...';
  }

  /*
   * 이 함수는 이전에 화면에 표시된 영화 카드들을 모두 제거한다.
   * 새 버튼을 눌렀을 때 기존 결과가 남아 있지 않도록
   * removeChild를 반복해서 사용한다.
   */

  /**
   * Removes all previous movie cards from the page.
   * @returns {void}
   */
  function clearResults() {
    const results = document.getElementById('movie-results');

    while (results.firstChild) {
      results.removeChild(results.firstChild);
    }
  }

  /*
   * 이 함수는 조건에 맞는 영화가 하나도 없을 때 안내 메시지를 표시한다.
   * 메시지도 HTML에 미리 써두는 것이 아니라,
   * createElement와 appendChild로 동적으로 추가한다.
   */

  /**
   * Shows a message when no movie results are found.
   * @returns {void}
   */
  function showNoResultsMessage() {
    const results = document.getElementById('movie-results');
    const message = document.createElement('p');

    message.textContent =
      '추천할 영화를 찾지 못했습니다. 다시 눌러보거나 다른 기분을 선택해 주세요.';
    message.classList.add('no-result-message');

    results.appendChild(message);
  }

  /*
   * 이 함수는 fetch 요청 중 문제가 생겼을 때 실행된다.
   * alert나 console.log만 쓰는 대신,
   * 사용자가 볼 수 있도록 페이지 안에 에러 메시지를 표시한다.
   */

  /**
   * Displays an error message on the page when the API request fails.
   * @returns {void}
   */
  function handleError() {
    clearResults();

    document.getElementById('error-message').textContent =
      '영화 정보를 불러오지 못했습니다. API key나 네트워크 상태를 확인해 주세요.';
  }

  /*
   * 이 함수는 fetch 응답이 정상인지 확인한다.
   * response.ok가 false이면 에러를 발생시켜 catch(handleError)로 넘긴다.
   * 정상 응답이면 다음 then으로 response를 그대로 넘긴다.
   */

  /**
   * Checks whether the fetch response was successful.
   * @param {Response} response - The response object from fetch.
   * @returns {Response} The response object if the request was successful.
   */
  function checkStatus(response) {
    if (!response.ok) {
      throw Error('Error in request: ' + response.statusText);
    }

    return response;
  }
})();
