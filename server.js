const express = require("express");
const { createClient } = require("redis");

const app = express();
const PORT = 4000;

app.use(express.json());

// Create Redis client
const redisClient = createClient({
  url: "redis://localhost:6379"
});

redisClient.connect().then(() => {
  console.log("Connected to Redis");
});

// Book seat
app.post("/book", async (req, res) => {
  const { seatNumber, user } = req.body;

  if (!seatNumber || !user) {
    return res.status(400).json({ message: "Seat number and user required" });
  }

  const seatKey = `seat:${seatNumber}`;

  // Check if seat already booked
  const existingBooking = await redisClient.get(seatKey);

  if (existingBooking) {
    return res.status(409).json({
      message: `Seat ${seatNumber} already booked by ${existingBooking}`
    });
  }

  // Lock seat
  await redisClient.set(seatKey, user);

  res.status(200).json({
    message: `Seat ${seatNumber} successfully booked by ${user}`
  });
});

// View all booked seats
app.get("/seats", async (req, res) => {
  const keys = await redisClient.keys("seat:*");

  const bookings = {};

  for (let key of keys) {
    const user = await redisClient.get(key);
    bookings[key] = user;
  }

  res.json(bookings);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});