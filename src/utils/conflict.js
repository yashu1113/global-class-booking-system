/**
 * Checks if two sessions overlap in time.
 * Mathematical overlap formula: startA < endB AND startB < endA
 * @param {object} s1 - Session 1 with start_time and end_time
 * @param {object} s2 - Session 2 with start_time and end_time
 * @returns {boolean}
 */
export const checkOverlap = (s1, s2) => {
  const start1 = new Date(s1.start_time || s1.startTime).getTime();
  const end1 = new Date(s1.end_time || s1.endTime).getTime();
  const start2 = new Date(s2.start_time || s2.startTime).getTime();
  const end2 = new Date(s2.end_time || s2.endTime).getTime();

  return start1 < end2 && start2 < end1;
};

/**
 * Checks if a list of sessions has internal overlaps.
 * Useful for validating an offering's sessions during creation.
 * @param {Array<object>} sessions 
 * @returns {boolean}
 */
export const hasInternalOverlap = (sessions) => {
  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      if (checkOverlap(sessions[i], sessions[j])) {
        return true;
      }
    }
  }
  return false;
};
