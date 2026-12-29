const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const message = document.getElementById("message");

const weatherDescriptions = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"], 45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Dense drizzle", "🌧️"],
  56: ["Freezing drizzle", "🌧️"], 57: ["Heavy freezing drizzle", "🌧️"],
  61: ["Light rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  66: ["Freezing rain", "🌧️"], 67: ["Heavy freezing rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "❄️"], 80: ["Rain showers", "🌦️"], 81: ["Showers", "🌧️"],
  82: ["Heavy showers", "⛈️"], 85: ["Snow showers", "🌨️"], 86: ["Heavy snow showers", "❄️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm with hail", "⛈️"], 99: ["Heavy thunderstorm", "⛈️"]
};

function describeWeather(code) {
  return weatherDescriptions[code] || ["Weather conditions", "🌤️"];
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

function formatDay(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("en", { weekday: "short" });
}

async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("City search is temporarily unavailable. Please try again.");
  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error("We couldn't find that city. Check the spelling and try again.");
  }
  return data.results[0];
}

async function getWeather(latitude, longitude) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Weather data could not be loaded. Please try again.");
  return response.json();
}

function renderCurrent(place, weather) {
  const current = weather.current;
  const [description, icon] = describeWeather(current.weather_code);
  document.getElementById("cityName").textContent = `${place.name}, ${place.country}`;
  document.getElementById("updatedAt").textContent = `Updated ${new Date(current.time).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}`;
  document.getElementById("temperature").textContent = `${Math.round(current.temperature_2m)}°`;
  document.getElementById("condition").textContent = description;
  document.getElementById("weatherIcon").textContent = icon;
  document.getElementById("humidity").textContent = `${current.relative_humidity_2m}%`;
  document.getElementById("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.getElementById("feelsLike").textContent = `${Math.round(current.apparent_temperature)}°C`;
}

function renderForecast(daily) {
  const grid = document.getElementById("forecastGrid");
  grid.innerHTML = "";

  for (let index = 1; index <= 5; index++) {
    const [description, icon] = describeWeather(daily.weather_code[index]);
    const card = document.createElement("article");
    card.className = "forecast-card";

    const day = document.createElement("div");
    day.className = "forecast-day";
    day.textContent = formatDay(daily.time[index]);

    const weatherIcon = document.createElement("div");
    weatherIcon.className = "forecast-icon";
    weatherIcon.textContent = icon;
    weatherIcon.setAttribute("aria-label", description);

    const temps = document.createElement("div");
    temps.className = "forecast-temps";
    temps.textContent = `${Math.round(daily.temperature_2m_max[index])}°`;
    const low = document.createElement("span");
    low.textContent = `${Math.round(daily.temperature_2m_min[index])}°`;
    temps.appendChild(low);

    const desc = document.createElement("div");
    desc.className = "forecast-desc";
    desc.textContent = description;

    card.append(day, weatherIcon, temps, desc);
    grid.appendChild(card);
  }
}

async function searchWeather(city) {
  const cleanCity = city.trim();
  if (!cleanCity) {
    showMessage("Please enter a city name.", true);
    cityInput.focus();
    return;
  }

  searchButton.disabled = true;
  searchButton.textContent = "Loading…";
  showMessage(`Finding the latest weather for ${cleanCity}…`);

  try {
    const place = await getCoordinates(cleanCity);
    const weather = await getWeather(place.latitude, place.longitude);
    renderCurrent(place, weather);
    renderForecast(weather.daily);
    showMessage(`Showing live weather for ${place.name}.`);
  } catch (error) {
    showMessage(error.message || "Something went wrong. Please try again.", true);
  } finally {
    searchButton.disabled = false;
    searchButton.innerHTML = 'Search <span>↗</span>';
  }
}

searchForm.addEventListener("submit", event => {
  event.preventDefault();
  searchWeather(cityInput.value);
});

searchWeather(cityInput.value);
