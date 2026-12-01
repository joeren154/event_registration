-- phpMyAdmin SQL Dump
-- version 5.1.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: May 11, 2025 at 04:40 AM
-- Server version: 10.4.21-MariaDB
-- PHP Version: 7.4.25

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `db_eventregistration`
--

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `notification_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `registration_id` int(11) NOT NULL,
  `message` varchar(255) NOT NULL,
  `status` varchar(50) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`notification_id`, `user_id`, `registration_id`, `message`, `status`, `is_read`, `created_at`) VALUES
(66, 5, 39, 'Your registration for seminar has been submitted and is pending approval', 'pending', 0, '2025-05-09 02:10:17'),
(67, 5, 39, 'Your registration for \'haha\' has been approved', 'approved', 0, '2025-05-09 02:10:35'),
(68, 5, 40, 'Your registration for seminar has been submitted and is pending approval', 'pending', 0, '2025-05-09 05:15:49'),
(69, 5, 40, 'Your registration for \'haha\' has been approved', 'approved', 0, '2025-05-09 05:16:39'),
(70, 5, 41, 'Your registration for seminar has been submitted and is pending approval', 'pending', 0, '2025-05-09 05:42:50'),
(71, 5, 41, 'Your registration for \'Computer Workshop\' has been approved', 'approved', 0, '2025-05-09 05:46:45'),
(72, 5, 42, 'Your registration for seminar has been submitted and is pending approval', 'pending', 0, '2025-05-11 02:16:58'),
(73, 5, 42, 'Your registration for \'howrayt\' has been rejected', 'rejected', 0, '2025-05-11 02:20:55'),
(79, 5, 48, 'Your registration for seminar has been submitted and is pending approval', 'pending', 0, '2025-05-11 02:40:01');

-- --------------------------------------------------------

--
-- Table structure for table `registrations`
--

CREATE TABLE `registrations` (
  `registration_id` int(11) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `seminar` int(11) DEFAULT NULL,
  `date` date DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `admin_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `registrations`
--

INSERT INTO `registrations` (`registration_id`, `name`, `email`, `phone`, `seminar`, `date`, `status`, `user_id`, `admin_id`) VALUES
(39, '', 'joerenreysegura@gmail.com', '', 17, '2025-05-09', 'approved', 5, 4),
(40, '', 'joerenreysegura@gmail.com', '', 18, '2025-05-09', 'approved', 5, 4),
(41, '', 'joerenreysegura@gmail.com', '', 19, '2025-05-09', 'approved', 5, 4),
(42, '', 'joerenreysegura@gmail.com', '', 20, '2025-05-11', 'rejected', 5, 4),
(48, '', 'joerenreysegura@gmail.com', '', 21, '2025-05-11', 'pending', 5, 4);

-- --------------------------------------------------------

--
-- Table structure for table `seminars`
--

CREATE TABLE `seminars` (
  `seminar_id` int(11) NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `capacity` int(11) NOT NULL,
  `date` date DEFAULT NULL,
  `start_time` time DEFAULT NULL,
  `end_time` time DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `speaker` int(11) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `admin_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `seminars`
--

INSERT INTO `seminars` (`seminar_id`, `title`, `capacity`, `date`, `start_time`, `end_time`, `location`, `speaker`, `description`, `admin_id`) VALUES
(17, 'haha', 50, '2025-05-10', '08:00:00', '10:00:00', 'Iloilo', 7, 'hahsah', 4),
(18, 'haha', 100, '2025-05-10', '08:00:00', '10:00:00', 'Iloilo', 7, 'hahaha', 4),
(19, 'Computer Workshop', 100, '2025-05-20', '08:00:00', '15:00:00', 'Iloilo', 8, 'this event will hold a computer workshop', 4),
(20, 'howrayt', 100, '2025-05-15', '09:00:00', '11:00:00', 'Iloilo', 7, 'hahah', 4),
(21, 'hehe', 50, '2025-06-01', '09:00:00', '11:00:00', 'Iloilo', 7, 'haha', 4);

-- --------------------------------------------------------

--
-- Table structure for table `speakers`
--

CREATE TABLE `speakers` (
  `speaker_id` int(11) NOT NULL,
  `first_name` varchar(255) DEFAULT NULL,
  `last_name` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `expertise` varchar(255) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `admin_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `speakers`
--

INSERT INTO `speakers` (`speaker_id`, `first_name`, `last_name`, `email`, `phone`, `expertise`, `bio`, `admin_id`) VALUES
(7, 'Aira Mae', 'Margarico', 'airademafelis05@gmail.com', '09669378933', 'asiha', 'ansha', 4),
(8, 'crismar', 'cabral', 'crismar@gmail.com', '091234567890', 'Computer', 'BS info tech', 4);

-- --------------------------------------------------------

--
-- Table structure for table `tb_admin`
--

CREATE TABLE `tb_admin` (
  `admin_id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `emailadd` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `tb_admin`
--

INSERT INTO `tb_admin` (`admin_id`, `username`, `password`, `emailadd`, `created_at`) VALUES
(4, 'Joeren', '$2y$10$T1LAum0wjLF2/s.6BlyGOuz5fSpXPILkOxKf1VZdtlRRao4UL0zDq', 'joeren@gmail.com', '2025-04-01 22:27:16'),
(8, 'admin', '$2y$10$izCSZdgRSfuYwdjJ5wCbTuAH0I7j1WYOyR8EhuhdYNkRTdC6Ia/bC', 'admin@gmail.com', '2025-04-27 14:01:11');

-- --------------------------------------------------------

--
-- Table structure for table `tb_attendee`
--

CREATE TABLE `tb_attendee` (
  `id` int(11) NOT NULL,
  `firstName` varchar(50) NOT NULL,
  `lastName` varchar(50) NOT NULL,
  `middleName` varchar(50) DEFAULT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `address` text NOT NULL,
  `birthdate` date NOT NULL,
  `gender` varchar(10) NOT NULL,
  `attendee_status` varchar(20) NOT NULL,
  `password` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `tb_attendee`
--

INSERT INTO `tb_attendee` (`id`, `firstName`, `lastName`, `middleName`, `email`, `phone`, `address`, `birthdate`, `gender`, `attendee_status`, `password`, `created_at`) VALUES
(5, 'Joeren Rey', 'Guzman', 'Segura', 'joerenreysegura@gmail.com', '09669378933', 'Cayan Este', '2005-01-11', 'Male', 'Student', '$2y$10$5zRtMk171Hx/4WcejgLWiOK3sCwNuKw.HITzqRShhRfJttqoObbwq', '2025-04-01 22:33:18'),
(6, 'Aira Mae', 'Margarico', 'Demafelis', 'airademafelis05@gmail.com', '09669378933', 'Pasig', '2000-04-04', 'Female', 'Student', '$2y$10$q8tphtggxe9FzNw9TnBzx.rrUup4v3FSGrDRqli2w1KRfzwhaXe6G', '2025-04-20 18:30:25'),
(7, 'Rechel', 'Capillo', 'Degala', 'rechel@gmail.com', '09123456789', 'Cayan Oeste', '2000-05-09', 'Female', 'Student', '$2y$10$48odld.6NmrT1zWCYF2TZ.UZxDT7mH2bCFQ7s5aHnJmNIqOVbx5WK', '2025-04-29 06:48:34');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`notification_id`),
  ADD KEY `fk_notification_user` (`user_id`),
  ADD KEY `fk_notification_registration` (`registration_id`);

--
-- Indexes for table `registrations`
--
ALTER TABLE `registrations`
  ADD PRIMARY KEY (`registration_id`),
  ADD KEY `fk_registration_seminar` (`seminar`),
  ADD KEY `fk_registration_user` (`user_id`),
  ADD KEY `fk_registration_admin` (`admin_id`);

--
-- Indexes for table `seminars`
--
ALTER TABLE `seminars`
  ADD PRIMARY KEY (`seminar_id`),
  ADD KEY `fk_seminar_speaker` (`speaker`),
  ADD KEY `fk_seminar_admin` (`admin_id`);

--
-- Indexes for table `speakers`
--
ALTER TABLE `speakers`
  ADD PRIMARY KEY (`speaker_id`),
  ADD KEY `fk_speaker_admin` (`admin_id`);

--
-- Indexes for table `tb_admin`
--
ALTER TABLE `tb_admin`
  ADD PRIMARY KEY (`admin_id`),
  ADD UNIQUE KEY `email` (`emailadd`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Indexes for table `tb_attendee`
--
ALTER TABLE `tb_attendee`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `notification_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=80;

--
-- AUTO_INCREMENT for table `registrations`
--
ALTER TABLE `registrations`
  MODIFY `registration_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=49;

--
-- AUTO_INCREMENT for table `seminars`
--
ALTER TABLE `seminars`
  MODIFY `seminar_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `speakers`
--
ALTER TABLE `speakers`
  MODIFY `speaker_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `tb_admin`
--
ALTER TABLE `tb_admin`
  MODIFY `admin_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `tb_attendee`
--
ALTER TABLE `tb_attendee`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notification_registration` FOREIGN KEY (`registration_id`) REFERENCES `registrations` (`registration_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_notification_user` FOREIGN KEY (`user_id`) REFERENCES `tb_attendee` (`id`);

--
-- Constraints for table `registrations`
--
ALTER TABLE `registrations`
  ADD CONSTRAINT `fk_registration_admin` FOREIGN KEY (`admin_id`) REFERENCES `tb_admin` (`admin_id`),
  ADD CONSTRAINT `fk_registration_seminar` FOREIGN KEY (`seminar`) REFERENCES `seminars` (`seminar_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_registration_user` FOREIGN KEY (`user_id`) REFERENCES `tb_attendee` (`id`);

--
-- Constraints for table `seminars`
--
ALTER TABLE `seminars`
  ADD CONSTRAINT `fk_seminar_admin` FOREIGN KEY (`admin_id`) REFERENCES `tb_admin` (`admin_id`),
  ADD CONSTRAINT `fk_seminar_speaker` FOREIGN KEY (`speaker`) REFERENCES `speakers` (`speaker_id`) ON DELETE SET NULL;

--
-- Constraints for table `speakers`
--
ALTER TABLE `speakers`
  ADD CONSTRAINT `fk_speaker_admin` FOREIGN KEY (`admin_id`) REFERENCES `tb_admin` (`admin_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
