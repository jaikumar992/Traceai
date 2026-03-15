from email_service import send_match_email 
result = send_match_email(to_email='traceai443@gmail.com', family_name='Priya', missing_person_name='Rahul Sharma', match_confidence=95.5, location='Jaipur, Rajasthan') 
print('SUCCESS! Email sent!' if result else 'FAILED!') 
