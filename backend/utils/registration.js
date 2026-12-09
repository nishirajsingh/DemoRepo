const roles=['Admin','Sales Manager','Sales Representative','Marketing Manager'];
export function validateRegistration(body){
 const {name,email,password,role='Sales Representative'}=body||{};
 if(typeof name!=='string'||!name.trim()||name.trim().length>120)throw Error('Name is required (maximum 120 characters)');
 if(typeof email!=='string'||email.trim().length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email.trim())||email.trim().split('@').length!==2)throw Error('Enter a valid email address');
 if(typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72)throw Error('Password must contain at least 12 characters and at most 72 UTF-8 bytes');
 if(!roles.includes(role))throw Error('Invalid role');
 return {name:name.trim(),email:email.trim().toLowerCase(),password,role};
}
