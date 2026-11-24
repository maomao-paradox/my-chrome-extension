fn prime_map(n: u32) -> Vec<u32> {
    let mut primes = vec![2, 3, 5, 7];
    if n < 4 {
        return primes;
    }
    let mut i = *primes.last().unwrap();
    while primes.len() < n as usize {
        i +=2;
        let mut y = 0;
        let mut is_prime = true;
        while y < primes.len() && primes[y] * primes[y] <= i {
            if i % primes[y] == 0 {
                is_prime = false;
                break;
            }
            y += 1;
        }
        if is_prime {
            primes.push(i);
        }
    }
    primes
}

fn main() {
    let pm = prime_map(1000);
    println!("{:?}", pm);
}