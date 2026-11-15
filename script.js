
const welcomeButton =
    document.getElementById("showMessageBtn");

const announcementText =
    document.getElementById("announcementText");

welcomeButton.addEventListener("click", function () {
    announcementText.textContent =
        "Welcome! Stay connected with our school.";
});
