USE application;


DROP TRIGGER IF EXISTS award_workout_points;

DELIMITER //

CREATE TRIGGER award_workout_points
AFTER INSERT ON WORKOUT_EXERCISE
FOR EACH ROW
BEGIN
    DECLARE v_Multiplier INT;

    SET v_Multiplier = CASE NEW.ExerciseID
        WHEN 1 THEN 2  -- Deadlift
        WHEN 2 THEN 1  -- Bicep Curl
        WHEN 3 THEN 3  -- Running
        WHEN 4 THEN 2  -- KB Swing
        WHEN 5 THEN 2  -- Pull-up
        WHEN 6 THEN 1  -- Tricep Pushdown
        WHEN 7 THEN 2  -- Leg Press
        WHEN 8 THEN 2  -- Bench Press
        WHEN 9 THEN 3  -- Rowing
        WHEN 10 THEN 2 -- Cycling
        ELSE NULL
    END;

    IF v_Multiplier IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Unknown exercise multiplier.';
    END IF;

    UPDATE RANKING AS r
    JOIN WORKOUT AS w
        ON w.UserID = r.UserID AND w.GymID = r.GymID
    SET r.Score = r.Score
        + FLOOR(TIME_TO_SEC(w.Duration) / 60 * v_Multiplier)
    WHERE w.WorkoutID = NEW.WorkoutID;
END//

DELIMITER ;
