import { test, describe, expect } from "bun:test";
import axios from "axios";

const BACKEND_URL = "http://localhost:3000"
const return_queue = "response_queue"

// test("signup is working fine", async () => {
//     const username = "Nishant" + Math.random()
//     const password = '123123'

//     const response = await axios.post(`${BACKEND_URL}/signup`, {
//         username,
//         password

//     })

//     expect(response.status).toBe(200)
//     expect(response.data.message).toBe("Signup successfull")
// })

// test("signin is workin fine", async () => {
//     const username = "Nishant" + Math.random()
//     const password = '123123'

//     const signupResponse = await axios.post(`${BACKEND_URL}/signup`, {
//         username,
//         password
//     })
//     expect(signupResponse.status).toBe(200)
//     expect(signupResponse.data.message).toBe("Signup successfull")

//     const signInresponse = await axios.post(`${BACKEND_URL}/signin`, {
//         username,
//         password
//     })
//     expect(signInresponse.status).toBe(200)
//     expect(signInresponse.data.message).toBe("SignIn successfull")

// })

// test("onramp works fine", async () => {
//     const username = "Nishant" + Math.random()
//     const password = '123123'
//     const callbackId = Math.floor(Math.random() * 1000)

//     const signupResponse = await axios.post(`${BACKEND_URL}/signup`, {
//         username,
//         password
//     })
//     expect(signupResponse.status).toBe(200)
//     expect(signupResponse.data.message).toBe("Signup successfull")

//     const signInresponse = await axios.post(`${BACKEND_URL}/signin`, {
//         username,
//         password
//     })
//     expect(signInresponse.status).toBe(200)
//     expect(signInresponse.data.message).toBe("SignIn successfull")

//     const token = signInresponse.data.token

//     const onrampResponse = await axios.post(`${BACKEND_URL}/onramp`, {
//         usd: 10,
//         return_queue,
//         callbackId
//     }, {
//         headers:{
//             'Authorization': `Bearer ${token}`,
//             'Content-Type': 'application/json'
//         }
//     })
//     expect(onrampResponse.status).toBe(200)
//     expect(onrampResponse.data.message).toBe("Onramp completed")

// })

// test("deposite works fine", async () => {
//     const username = "Nishant" + Math.random()
//     const password = '123123'
//     const callbackId = Math.floor(Math.random() * 1000)

//     const signupResponse = await axios.post(`${BACKEND_URL}/signup`, {
//         username,
//         password
//     })
//     expect(signupResponse.status).toBe(200)
//     expect(signupResponse.data.message).toBe("Signup successfull")

//     const signInresponse = await axios.post(`${BACKEND_URL}/signin`, {
//         username,
//         password
//     })
//     expect(signInresponse.status).toBe(200)
//     expect(signInresponse.data.message).toBe("SignIn successfull")

//     const token = signInresponse.data.token

//     const depositResponse = await axios.post(`${BACKEND_URL}/deposite`, {
//         qty: 10,
//         return_queue,
//         callbackId,
//         ticker: "sol"
//     }, {
//         headers:{
//             'Authorization': `Bearer ${token}`,
//             'Content-Type': 'application/json'
//         }
//     })

//     expect(depositResponse.status).toBe(200)
//     expect(depositResponse.data.message).toBe("Deposite success")

// })

// test("get_balance works fine", async () => {
//     const username = "Nishant" + Math.random()
//     const password = '123123'
//     const callbackId = Math.floor(Math.random() * 1000)

//     const signupResponse = await axios.post(`${BACKEND_URL}/signup`, {
//         username,
//         password
//     })
//     expect(signupResponse.status).toBe(200)
//     expect(signupResponse.data.message).toBe("Signup successfull")

//     const signInresponse = await axios.post(`${BACKEND_URL}/signin`, {
//         username,
//         password
//     })
//     expect(signInresponse.status).toBe(200)
//     expect(signInresponse.data.message).toBe("SignIn successfull")

//     const token = signInresponse.data.token

//     const depositResponse = await axios.post(`${BACKEND_URL}/onramp`, {
//         usd: 10,
//         return_queue,
//         callbackId,
//     }, {
//         headers:{
//             'Authorization': `Bearer ${token}`,
//             'Content-Type': 'application/json'
//         }
//     })
    
//     expect(depositResponse.status).toBe(200)
//     expect(depositResponse.data.message).toBe("Onramp completed")

//     const getBalance_Response = await axios.post(`${BACKEND_URL}/getbalance`, {
//         callbackId
//     }, {
//         headers:{
//             'Authorization': `Bearer ${token}`,
//             'Content-Type': 'application/json'
//         }
//     })

//     expect(getBalance_Response.status).toBe(200)
//     expect(getBalance_Response.data.result.USD).toBe('10')
//     expect(getBalance_Response.data.message).toBe("balance fetch successfully")
// })

// test("create order works fine", async() => {
//     const username = "Nishant" + Math.random()
//     const password = '123123'
//     const callbackId = Math.floor(Math.random() * 1000)

//     const signupResponse = await axios.post(`${BACKEND_URL}/signup`, {
//         username,
//         password
//     })
//     expect(signupResponse.status).toBe(200)
//     expect(signupResponse.data.message).toBe("Signup successfull")

//     const signInresponse = await axios.post(`${BACKEND_URL}/signin`, {
//         username,
//         password
//     })
//     expect(signInresponse.status).toBe(200)
//     expect(signInresponse.data.message).toBe("SignIn successfull")

//     const token = signInresponse.data.token

//     const depositResponse = await axios.post(`${BACKEND_URL}/onramp`, {
//         usd: 10,
//         return_queue,
//         callbackId,
//     }, {
//         headers:{
//             'Authorization': `Bearer ${token}`,
//             'Content-Type': 'application/json'
//         }
//     })
    
//     expect(depositResponse.status).toBe(200)
//     expect(depositResponse.data.message).toBe("Onramp completed")

        
    
//     const OrderResponse = await axios.post(`${BACKEND_URL}/order`, {
//         type :"bids",
//         price: 10,
//         qty: 20,
//         callbackId,
//     }, {
//         headers:{
//             'Authorization': `Bearer ${token}`,
//             'Content-Type': 'application/json'
//         }
//     })
    
//     console.log(JSON.parse(OrderResponse.data.fills.result))
    


    
// })

test("cancel order works fine", async() => {

    const username = "Nishant" + Math.random()
    const password = '123123'
    
    const username1 = "Nishant" + Math.random()
    const password1 = '123123'

    const callbackId = Math.floor(Math.random() * 1000)
    
    const signupResponse = await axios.post(`${BACKEND_URL}/signup`, {
        username,
        password
    })
    expect(signupResponse.status).toBe(200)
    expect(signupResponse.data.message).toBe("Signup successfull")
    
    
    const signupResponse1 = await axios.post(`${BACKEND_URL}/signup`, {
        username : username1,
        password : password1
    })

    expect(signupResponse1.status).toBe(200)
    expect(signupResponse1.data.message).toBe("Signup successfull")
    
    const signInresponse = await axios.post(`${BACKEND_URL}/signin`, {
        username,
        password
    })
    expect(signInresponse.status).toBe(200)
    expect(signInresponse.data.message).toBe("SignIn successfull")
    

    const token = signInresponse.data.token
    
    const signInresponse1 = await axios.post(`${BACKEND_URL}/signin`, {
         username : username1,
        password : password1
    })
    expect(signInresponse1.status).toBe(200)
    expect(signInresponse1.data.message).toBe("SignIn successfull")

    
    const token1 = signInresponse1.data.token
    
    const onrampResponse = await axios.post(`${BACKEND_URL}/onramp`, {
        usd: 10,
        return_queue,
        callbackId,
    }, {
        headers:{
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    

    expect(onrampResponse.status).toBe(200)
    expect(onrampResponse.data.message).toBe("Onramp completed")
    
    const onrampResponse1 = await axios.post(`${BACKEND_URL}/onramp`, {
        usd: 10,
        return_queue,
        callbackId,
    }, {
        headers:{
            'Authorization': `Bearer ${token1}`,
            'Content-Type': 'application/json'
        }
    })
    
    expect(onrampResponse1.status).toBe(200)
    expect(onrampResponse1.data.message).toBe("Onramp completed")
    
    
    const depositeResponse = await axios.post(`${BACKEND_URL}/deposite`, {
        qty: 10,
        ticker: 'sol'
    }, {
        headers:{
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    
    expect(depositeResponse.status).toBe(200)
    expect(onrampResponse.data.message).toBe("Onramp completed")
    

    const OrderResponse = await axios.post(`${BACKEND_URL}/order`, {
        type :"ask",
        price: 5,
        qty: 1,
    }, {
        headers:{
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    
    console.log(OrderResponse.data)
    

    const OrderResponse1 = await axios.post(`${BACKEND_URL}/order`, {
        type :"bids",
        price: 5,
        qty: 1,
    }, {
        headers:{
            'Authorization': `Bearer ${token1}`,
            'Content-Type': 'application/json'
        }
    })
    
    console.log("hello there")
    console.log(OrderResponse1.data)

    //todo: write the test when sell order is save then order the buyer 
    // and rewrite the inmemory data of engine


    // const OrderResponse2 = await axios.post(`${BACKEND_URL}/order`, {
    //     type :"bids",
    //     price: 5,
    //     qty: 1,
    // }, {
    //     headers:{
    //         'Authorization': `Bearer ${token}`,
    //         'Content-Type': 'application/json'
    //     }
    // })
    
    // console.log("hello there")
    // console.log(OrderResponse2.data)

    // const order = OrderResponse.data.fills.result
    // const orderId = order[order.length-1].orderId

    // const CancelOrderResponse = await axios.post(`${BACKEND_URL}/cancel`, {
    //     type :"ask",
    //     price: 10,
    //     orderId: orderId
        
    // }, {
    //     headers:{
    //         'Authorization': `Bearer ${token}`,
    //         'Content-Type': 'application/json'
    //     }
    // })
    
    // expect(CancelOrderResponse.data.message).toBe("success");
        
})
